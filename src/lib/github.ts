import { IMAGE_DIR, PRODUCT_DIR, UUID, validateProduct, type Laptop } from './product';

export class GitHubError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

type Ref = { object: { sha: string } };
type Commit = { sha: string; tree: { sha: string } };
type TreeEntry = { path: string; type: string; sha: string; size?: number };
type Tree = { sha: string; tree: TreeEntry[]; truncated: boolean };
type BlobPayload = { content: string; encoding: string };
type Workflow = {
  head_sha: string;
  head_branch: string;
  status: string;
  conclusion: string | null;
  html_url: string;
  event: string;
};

export type PublishedLaptop = { product: Laptop; sha: string };
export type Pull = {
  number: number;
  title: string;
  html_url: string;
  merged_at: string | null;
  merge_commit_sha: string | null;
  head: { ref: string; sha: string; repo: { full_name: string } | null };
};

export type Change = {
  operationId: string;
  id: string;
  original?: PublishedLaptop;
  product?: Laptop;
  uploads: Map<string, File>;
};

function decodeBase64(content: string) {
  return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g, '')), (char) => char.charCodeAt(0)));
}

async function fileBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parts: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 16_384) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, offset + 16_384)));
  }
  return btoa(parts.join(''));
}

export class GitHub {
  private readonly endpoint: string;
  private readonly controller = new AbortController();
  private token: string;

  constructor(readonly repo: string, readonly branch: string, token: string) {
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw new Error('Repo GitHub chưa được cấu hình đúng.');
    this.endpoint = '/repos/' + repo;
    this.token = token;
  }

  disconnect() {
    this.token = '';
    this.controller.abort();
  }

  private async request<T>(route: string, data?: unknown, method = 'POST'): Promise<T> {
    if (!this.token) throw new Error('Kết nối GitHub đã đóng.');
    const response = await fetch('https://api.github.com' + route, {
      method: data === undefined ? 'GET' : method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + this.token,
        ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      signal: this.controller.signal,
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    if (!response.ok) {
      let detail = '';
      try {
        const result = await response.json() as { message?: string };
        detail = typeof result.message === 'string' ? result.message : '';
      } catch { /* Một số phản hồi lỗi không chứa JSON. */ }
      throw new GitHubError(response.status, describeGitHubError(response.status, detail));
    }
    return response.json() as Promise<T>;
  }

  private get<T>(route: string) {
    return this.request<T>(this.endpoint + route);
  }

  async connect() {
    const { login } = await this.request<{ login: string }>('/user');
    const repository = await this.get<{ permissions?: { push: boolean } }>('');
    if (!repository.permissions?.push) throw new Error('Tài khoản GitHub thiếu quyền ghi vào repo đã cấu hình.');
    return login;
  }

  private async reference(branch: string) {
    return this.get<Ref>('/git/ref/heads/' + branch.split('/').map(encodeURIComponent).join('/'));
  }

  private async main() {
    const ref = await this.reference(this.branch);
    return this.get<Commit>('/git/commits/' + ref.object.sha);
  }

  private async productEntries(tree: string) {
    for (const directory of PRODUCT_DIR.split('/')) {
      const current = await this.get<Tree>('/git/trees/' + tree);
      const child = current.tree.find((item) => item.path === directory && item.type === 'tree');
      if (!child) return [];
      tree = child.sha;
    }
    const entries = await this.get<Tree>('/git/trees/' + tree);
    if (entries.truncated) throw new Error('GitHub trả về danh mục chưa đầy đủ.');
    return entries.tree.filter((item) => item.type === 'blob' && item.path.endsWith('.json'));
  }

  async listProducts() {
    const head = await this.main();
    const entries = await this.productEntries(head.tree.sha);
    const products: PublishedLaptop[] = [];
    for (let offset = 0; offset < entries.length; offset += 8) {
      const group = entries.slice(offset, offset + 8);
      const loaded = await Promise.all(group.map(async ({ path, sha }) => {
        const blob = await this.get<BlobPayload>('/git/blobs/' + sha);
        const data: unknown = JSON.parse(decodeBase64(blob.content));
        if (Object.keys(validateProduct(data, path.slice(0, -5))).length) throw new Error('Tệp trong nhánh xuất bản không hợp lệ: ' + path);
        return { product: data as Laptop, sha };
      }));
      products.push(...loaded);
    }
    return products.sort((a, b) => b.product.createdAt.localeCompare(a.product.createdAt) || a.product.id.localeCompare(b.product.id));
  }

  private async findPull(branch: string) {
    const owner = this.repo.split('/')[0];
    const result = await this.get<Pull[]>('/pulls?' + new URLSearchParams({
      state: 'all', head: owner + ':' + branch, base: this.branch, per_page: '1',
    }));
    return result.find((pull) => this.managedPull(pull));
  }

  private managedPull(pull: Pull) {
    const [prefix, id, operation, extra] = pull.head.ref.split('/');
    return prefix === 'cms' && UUID.test(id) && UUID.test(operation) && extra === undefined
      && pull.head.repo?.full_name.toLowerCase() === this.repo.toLowerCase();
  }

  async listUpdates() {
    const open: Pull[] = [];
    for (let page = 1; ; page++) {
      const group = await this.get<Pull[]>(`/pulls?state=open&base=${encodeURIComponent(this.branch)}&per_page=100&page=${page}`);
      open.push(...group.filter((pull) => this.managedPull(pull)));
      if (group.length < 100) break;
    }
    const closed = await this.get<Pull[]>(`/pulls?state=closed&base=${encodeURIComponent(this.branch)}&sort=updated&direction=desc&per_page=30`);
    return [...open, ...closed.filter((pull) => this.managedPull(pull) && pull.merged_at)];
  }

  async getPull(number: number) {
    const pull = await this.get<Pull>('/pulls/' + number);
    if (!this.managedPull(pull)) throw new Error('Pull request này không thuộc CMS của repo.');
    return pull;
  }

  async assertUnchanged(pull: Pull) {
    const id = pull.head.ref.split('/')[1];
    if (!this.managedPull(pull)) throw new Error('Nhánh cập nhật CMS không hợp lệ.');
    const productPath = PRODUCT_DIR + '/' + id + '.json';
    const allowed = (path: string) => path === productPath ||
      (path.startsWith(IMAGE_DIR + '/' + id + '-') && /^[a-z0-9-]+\.(?:jpe?g|png|webp)$/.test(path.slice(IMAGE_DIR.length + 1)));
    const [commit, files] = await Promise.all([
      this.get<Commit & { parents: { sha: string }[] }>('/git/commits/' + pull.head.sha),
      this.get<{ filename: string; previous_filename?: string }[]>('/pulls/' + pull.number + '/files?per_page=100'),
    ]);
    if (!files.some((file) => file.filename === productPath) || files.length > 11 ||
      files.some((file) => !allowed(file.filename) || (file.previous_filename && !allowed(file.previous_filename)))) {
      throw new Error('Pull request có thay đổi ngoài dữ liệu và ảnh của sản phẩm. Kiểm tra trên GitHub.');
    }
    if (commit.parents.length !== 1) throw new Error('Lần cập nhật cần được xem lại trên GitHub.');
    const previous = await this.get<Commit>('/git/commits/' + commit.parents[0].sha);
    const current = await this.main();
    const [oldEntries, newEntries] = await Promise.all([this.productEntries(previous.tree.sha), this.productEntries(current.tree.sha)]);
    if (oldEntries.find((entry) => entry.path === id + '.json')?.sha !== newEntries.find((entry) => entry.path === id + '.json')?.sha) {
      throw new Error('Sản phẩm đã thay đổi sau khi gửi. Hãy tải dữ liệu mới và tạo cập nhật lại.');
    }
  }

  async send(change: Change) {
    if (!UUID.test(change.id) || !UUID.test(change.operationId) ||
      (change.product && Object.keys(validateProduct(change.product, change.id)).length)) {
      throw new Error('Dữ liệu cập nhật không đúng định dạng.');
    }
    const branch = 'cms/' + change.id + '/' + change.operationId;
    const existing = await this.findPull(branch);
    if (existing) return existing;

    let sent: Ref | undefined;
    try {
      sent = await this.reference(branch);
    } catch (error) {
      if (!(error instanceof GitHubError) || error.status !== 404) throw error;
    }

    if (!sent) await this.saveCommit(change, branch);
    const action = !change.product ? 'Xóa' : change.original ? 'Sửa' : 'Thêm';
    const title = action + ' laptop: ' + (change.product?.name || change.original?.product.name || change.id);
    return this.request<Pull>(this.endpoint + '/pulls', { title, head: branch, base: this.branch });
  }

  private async saveCommit(change: Change, branch: string) {
    const head = await this.main();
    const entries = await this.productEntries(head.tree.sha);
    const existing = entries.find((entry) => entry.path === change.id + '.json');
    if (existing?.sha !== change.original?.sha) {
      throw new Error('Sản phẩm đã được thay đổi. Tải danh sách mới trước khi lưu lại.');
    }

    const files: { path: string; mode: '100644'; type: 'blob'; content?: string; sha?: string | null }[] = [];
    const productPath = PRODUCT_DIR + '/' + change.id + '.json';
    const value = change.product;
    if (value) {
      files.push({ path: productPath, mode: '100644', type: 'blob', content: JSON.stringify(value, null, 2) + '\n' });
      for (const name of value.images) {
        const file = change.uploads.get(name);
        if (file) {
          const blob = await this.request<{ sha: string }>(this.endpoint + '/git/blobs', { encoding: 'base64', content: await fileBase64(file) });
          files.push({ path: IMAGE_DIR + '/' + name, mode: '100644', type: 'blob', sha: blob.sha });
        }
      }
    } else {
      files.push({ path: productPath, mode: '100644', type: 'blob', sha: null });
    }

    // Tên ảnh bắt đầu bằng ID của sản phẩm theo schema, nên ảnh này không thuộc sản phẩm khác.
    for (const name of change.original?.product.images || []) {
      if (!value?.images.includes(name)) files.push({ path: IMAGE_DIR + '/' + name, mode: '100644', type: 'blob', sha: null });
    }

    const tree = await this.request<Tree>(this.endpoint + '/git/trees', { base_tree: head.tree.sha, tree: files });
    const commit = await this.request<Commit>(this.endpoint + '/git/commits', {
      message: 'Cập nhật laptop ' + change.id,
      tree: tree.sha,
      parents: [head.sha],
    });
    await this.request<Ref>(this.endpoint + '/git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha });
  }

  private async workflows(params: Record<string, string>) {
    const result = await this.get<{ workflow_runs: Workflow[] }>('/actions/workflows/pages.yml/runs?' + new URLSearchParams({ per_page: '20', ...params }));
    return result.workflow_runs;
  }

  async check(pull: Pull) {
    const runs = await this.workflows({ event: 'pull_request', branch: pull.head.ref, head_sha: pull.head.sha });
    return runs.find((run) => run.head_sha === pull.head.sha);
  }

  async merge(pull: Pull) {
    return this.request<{ merged: boolean; sha: string; message: string }>(
      this.endpoint + '/pulls/' + pull.number + '/merge',
      { sha: pull.head.sha, merge_method: 'squash' },
      'PUT',
    );
  }

  async deployment(sha: string) {
    const runs = await this.workflows({ event: 'push', branch: this.branch, head_sha: sha });
    const exact = runs.find((run) => run.head_sha === sha);
    if (exact && (exact.conclusion === 'success' || exact.status !== 'completed')) return exact;

    const later = await this.workflows({ branch: this.branch, status: 'success' });
    const published = later.find((run) => run.event === 'push' || run.event === 'workflow_dispatch');
    if (published) {
      const relation = await this.get<{ status: string }>('/compare/' + sha + '...' + published.head_sha);
      if (relation.status === 'identical' || relation.status === 'ahead') return published;
    }
    return exact;
  }
}

function describeGitHubError(code: number, message: string) {
  if (code === 401) return 'Token GitHub không hợp lệ hoặc đã hết hạn.';
  if (code === 403 && /rate limit/i.test(message)) return 'GitHub đang giới hạn số yêu cầu. Vui lòng đợi rồi thử lại.';
  if (code === 403) return 'GitHub từ chối thao tác. Kiểm tra quyền token, quyền tài khoản hoặc quy tắc nhánh.';
  if (code === 404) return 'GitHub không tìm thấy dữ liệu hoặc token không có quyền truy cập.';
  if (code === 405) return 'Chưa thể merge. Kiểm tra yêu cầu phê duyệt, trạng thái kiểm tra và xung đột trên GitHub.';
  if (code === 409) return 'Dữ liệu đã thay đổi. Làm mới trạng thái trước khi thử lại.';
  if (code === 422) return 'GitHub từ chối dữ liệu gửi lên. Kiểm tra nhánh hoặc pull request hiện có.';
  return 'GitHub trả về lỗi ' + code + '. Thử lại sau.';
}
