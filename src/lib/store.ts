const address = '123 Trường Chinh, TP. Huế';
const phone = '0909 903 678';

type StorePolicy = { text: string } | { url: string };

const storeInformation: {
  openingHours?: string;
  warrantyPolicy?: StorePolicy;
  returnPolicy?: StorePolicy;
} = {
  openingHours: '08:00–19:00',
  warrantyPolicy: {
    text: [
      'Bạn có thể xem thời hạn bảo hành ở trang chi tiết của từng máy hoặc trên chứng từ mua hàng. Nếu cần xác nhận phạm vi bảo hành trước khi mua, vui lòng gửi mã máy cho cửa hàng.',
      `Khi máy gặp lỗi, hãy gọi hoặc nhắn Zalo ${phone} và mô tả tình trạng. Nếu đến cửa hàng, vui lòng mang theo máy và chứng từ mua hàng nếu có để cửa hàng đối chiếu.`,
      'Sau khi kiểm tra, cửa hàng sẽ thông báo phương án xử lý và thời gian dự kiến.',
    ].join('\n\n'),
  },
  returnPolicy: {
    text: [
      `Để gửi yêu cầu đổi hoặc trả máy, hãy gọi hoặc nhắn Zalo ${phone}. Vui lòng cho biết tên hoặc mã máy, ngày mua và lý do đổi trả.`,
      'Khi mang máy đến cửa hàng, bạn có thể mang theo phụ kiện đã nhận và chứng từ mua hàng nếu có. Cửa hàng sẽ đối chiếu thông tin giao dịch, kiểm tra tình trạng máy và thông báo phương án xử lý.',
      'Việc đổi, trả hoặc hoàn tiền được thực hiện theo quy định của pháp luật và các điều kiện đã thỏa thuận khi mua hàng.',
    ].join('\n\n'),
  },
};

export const store = {
  address,
  phone,
  phoneLink: 'tel:+84909903678',
  zaloLink: 'https://zalo.me/0909903678',
  directionsLink: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(address),
  ...storeInformation,
};

export const storePolicies = [
  { id: 'footer-warranty-policy', label: 'Chính sách bảo hành', policy: store.warrantyPolicy },
  { id: 'footer-return-policy', label: 'Chính sách đổi trả', policy: store.returnPolicy },
];
