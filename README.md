# emcoin-game

Prototype EmCoin 3D cho nhóm chơi chung một máy hoặc nhiều trình duyệt, ưu tiên màn hình ngang. Mở index.html để chọn Góc Học Tập, Góc Nhỏ Ánh Sao hoặc Đảo Trao Gửi. Mỗi tệp GocHocTap.html, AnhSao.html và EmCoin.html cũng mở trực tiếp được khi ngoại tuyến.

![Hai xúc xắc trong Góc Học Tập](study.png)

## Chơi qua mạng: server và client

    npm ci
    npm run build:client
    npm run serve

Mở http://127.0.0.1:4190. Trang chủ cho tạo phòng, vào phòng bằng mã hoặc mã QR, và chơi chung một máy. Muốn điện thoại cùng Wi-Fi vào được, chạy `npm run serve -- --lan` rồi mở địa chỉ được in ra.

- **client/** chỉ gồm trang chủ (home.*) và phần nối mạng (link.*). Bàn 3D, hiệu ứng, âm thanh, luật và mọi bảng được build.cjs đóng gói thẳng từ các module của prototype ở thư mục gốc, nên sửa prototype rồi build lại là client có ngay.
- **server/room.cjs** giữ một ván: luật chạy ở server, đồng hồ chung, ghế, tên. **server/store.cjs** ghi ván ra đĩa. **server/index.cjs** phục vụ trang, mở phòng và nối WebSocket.
- Khởi động lại server không mất ván. Đóng trang rồi mở lại vẫn đúng ghế. Không còn ai trong phòng thì đồng hồ dừng, phòng giữ 24 giờ. Rời phòng, hoặc vắng quá 5 phút, thì bạn khác được ngồi vào ghế đó.
- Nhật ký chỉ nằm trên máy người viết. Tin nhắn được chuyển đi, không lưu. Tên người chơi có trong file của phòng ở server/data.
- Chưa có tài khoản, kiểm duyệt tin nhắn hay trang quản trị. Ai có mã phòng đều vào được.

Biến môi trường: PORT (4190), HOST=0.0.0.0, DATA_DIR, TRUST_PROXY=1 khi đứng sau một reverse proxy. Khi đưa lên mạng cần HTTPS ở proxy.

    npm run test:server    # luật qua mạng, ghế, khởi động lại, trọn ván 5–10 người
    npm run test:client    # trang chủ, mời, vào phòng, mất mạng, rời phòng, điện thoại dọc
    npm run test:looks     # so từng điểm ảnh với prototype
    npm run parity         # chạy lại test trình duyệt của prototype trên client mới

Các lệnh dưới đây là của bản prototype gốc, vẫn chạy riêng được.

## Thử một ván

Chọn Menu → Phòng mẫu để đổi số người. Có thể ghi nhật ký trước khi bấm Bắt đầu. Chọn Xem vai hoặc Sẵn sàng. Chạm một trong hai viên hoặc bấm Tung 2 xúc xắc. Kéo để xoay, dùng hai ngón hoặc con lăn để thu phóng. Chạm một bộ thẻ để xem nội dung. Menu → Xem cảnh cho phép thử riêng một ô hoặc xem điều kiện thắng trong ván mẫu mới.

## Luật dùng để thử nghiệm

Đối chiếu Rulebook trang in 1–6, bản đồ 30 ô và quy ước print/v3 của server (game-protocol-v3, mục 6). Đây là biến thể hai xúc xắc của prototype.

- Hai viên sáu mặt gieo độc lập. Cộng hai mặt trên, đi 2–12 ô theo chiều kim đồng hồ, không thưởng lượt khi ra đôi. Trang 3 minh họa hai viên nhưng không nêu công thức cộng. Server tham chiếu vẫn dùng một viên. Không nối trực tiếp hai phiên bản này.
- 5–6 người dùng 16 thẻ cảm xúc. 7–10 người dùng 32 thẻ theo quyết định của dự án cho nhóm 7. Bản in ghi 8–10 cho chế độ đầy đủ và 5–8 ở phần chuẩn bị.
- Mỗi người nhận 1 EmCoin, EmHealth bắt đầu ở 0. Một quân chung đi tiếp từ vị trí trước đó. Người sau chủ phòng tung đầu tiên. Vai được chia ngẫu nhiên, công khai.
- Người tung rút Tình huống và có thể chọn nhiều cảm xúc. EMPASS cho phép bỏ chia sẻ. Kết Nối phản hồi trước, Gợi Mở đọc Phản tư, các bạn còn lại có thể động viên. Không yêu cầu nhập câu chuyện hay câu trả lời riêng tư. Mỗi người có thể góp một xu mỗi lượt.
- Dừng ở ô nào người tung cũng nhận một xu, May Mắn nhận hai. Riêng Bão và Nghỉ Chân không cho xu (bảng COINS trong rules.js). Đây là thay đổi so với bản in, nơi chỉ Khởi Hành và May Mắn cho một xu: với luật cũ, nhóm 5 bạn góp đều vẫn cần khoảng 170 lượt mới thắng, luật mới còn khoảng 13 lượt.
- Bão trừ tối đa một xu chung và có người tạm im lặng. Ô Thường chia lại vai. Ngủ Quên chuyển nhiệm vụ cho Quản Trò trong ba lượt tính cả lượt hiện tại.
- May Mắn, Ôm Ấp và Nghỉ Chân bỏ lượt kể. May Mắn cho phép Chữa Lành nếu có vai. Ôm Ấp rút Bí kíp tự ôm cho một bạn hoặc cả nhóm. Nghỉ Chân góp bắt buộc nếu còn xu, tính vào hạn mức của lượt.
- Không tự thắng ở ô 15. Cần EmHealth đạt ít nhất 3 × số người và mọi ví cá nhân rỗng. Nhóm gửi quân chung và kết thúc sau nhật ký cuối.

## Phạm vi

Người điều phối thao tác thay các ghế. Trình duyệt không xác thực danh tính hoặc kiểm tra nội dung trao đổi bằng lời. Nhật ký nằm trong bộ nhớ của trang dùng chung, không có khóa riêng theo người. Dùng nhật ký giấy nếu cần riêng tư. Khi có nhiều người giữ cùng vai, prototype chọn người hợp lệ đầu tiên. Bộ đếm giờ chuyển bước là tùy chọn thiết kế của bản thử. Một số bước bắt buộc như chọn người bị im lặng chờ người điều phối.

## Chơi cùng phòng

Sau khi cài gói bằng npm ci, chạy npm start. Mở http://127.0.0.1:4186/?room=emcoin trên hai tab. Người vào đầu điều phối ván. Mỗi kết nối nhận một ghế với tên mẫu, người điều phối hỗ trợ các ghế trống. Tải lại cùng tab để lấy lại ghế. Muốn đổi nhóm, mở Menu → Đổi phòng và nhập cùng mã gồm 4–32 ký tự chữ, số, gạch ngang hoặc gạch dưới.

Để thử trên nhiều thiết bị trong mạng nội bộ tin cậy, chạy node room.cjs --lan rồi mở địa chỉ IP nội bộ được in ra ở máy chủ. Trong menu chọn Mời bạn để sao chép đường dẫn đang mở. Có thể thay đường dẫn bằng /EmCoin.html, /AnhSao.html hoặc /GocHocTap.html và giữ nguyên mã phòng. Thêm &seats=7 đến &seats=10 hoặc &seats=6 khi tạo phòng mới để đổi số ghế. Mặc định là 5.

Máy chủ quyết định xúc xắc, lá rút, lượt và số xu. Đồng hồ chung áp dụng cho bước có giới hạn. Thành viên có thể tự góp xu, động viên và chat. Tin nhắn được chuyển trực tiếp, nhật ký không gửi lên máy chủ. Ván chỉ giữ trong RAM và xóa sau 5 phút khi không còn kết nối. Không có đăng nhập, kiểm duyệt tin nhắn hoặc lưu ván khi khởi động lại. Chỉ thử với nhóm tin cậy có người lớn hướng dẫn. HTML mở từ tệp là bản chơi chung một máy.

## Bạn nhỏ 3D

Menu → Bật bạn nhỏ 3D. Chạm để nhảy, kéo để di chuyển, chạm hai lần để chọn hành động, cảm xúc và màu. Khi chọn thẻ cảm xúc, bạn nhỏ diễn một trong tám cảm xúc theo bảng feelingMoods trong app.js. Dáng và nhịp của từng chuyển động nằm trong CLIPS ở bean.js. Bong bóng thoại và khẩu hình theo từng chữ nằm ở talk.js: tin nhắn trong khung trò chuyện, nút Nói và lúc chọn thẻ cảm xúc đều được bạn nhỏ đọc lên.

Khi xu dừng, bạn nhỏ phản ứng một lần theo loại ô (bảng landings trong bean.js), không nói và không đổi cảm xúc đang chọn. Kiểm tra bằng `node reaction.test.cjs`.

Xem riêng từng chuyển động: mở BanNho.html. Dựng lại trang này bằng `node preview.cjs`.

Ghi chú về phong cách nhân vật nằm trong docs/memory.

## Hiệu ứng

vfx.js vẽ bụi xúc xắc, vệt xu, tia ở ô vừa chạm và hạt riêng của tám loại ô. Mọi hạt tính từ đồng hồ của cú tung và gom vào một lần vẽ. coins.js cho xu bay từ ô vừa dừng vào ví người chơi, và từ ví vào quỹ chung. Tới bước góp, ví chung hiện giữa bàn với đủ chỗ trống cần lấp, một xu mờ bay mẫu để chỉ đường. party.js lo phần trên màn hình: ánh sáng khi thẻ mở, trái tim khi góp xu, pháo giấy khi cả nhóm thắng. Cả hai tắt khi máy bật giảm chuyển động. Kiểm tra bằng `node vfx.test.cjs`.

## Giao diện dưới bàn

Khuôn mặt cả nhóm nằm một hàng dưới bàn. Bạn đang tới lượt to hơn và sáng viền, số xu ở góc mặt. Khi cần chọn bạn hoặc góp xu thì chạm thẳng vào mặt. crew.js cho tin nhắn bật thành bong bóng trên mặt người gửi, còn khung chat đầy đủ mở bằng nút góc trái. Nhật ký viết như khung chat, chỉ nằm trên máy người viết và mất khi tải lại trang.

## Hướng dẫn trong game

Mở bằng nút ?, bằng nút Ô này làm gì? khi vừa dừng, hoặc chạm một ô trên bàn rồi bấm nút ? để xem đúng ô đó. Chạm ô chỉ chạy hiệu ứng và hiện mũi tên chỉ vào nút ?, tới khi người chơi đã mở hướng dẫn một lần. Đây là một bảng phẳng: chạm ô nào hiện ngay ảnh và các bước của ô đó. Nội dung nằm trong guidebook.js, phải khớp với route() và resolve() trong rules.js. Đồng hồ của ván chơi chung một máy dừng khi đang đọc, còn phòng nhiều máy vẫn chạy.

Ảnh chụp từ bàn 3D thật và nằm ở guide-assets. Khi đổi hình bàn: chạy `npm run build`, `node guide-shots.cjs`, rồi build lại. Kiểm tra bằng `node guidebook.test.cjs`.

## Độ mượt

Game chuẩn bị mọi shader lúc mở để cú tung đầu không khựng. pace.js đo nhịp khung hình khi chơi và hạ độ nét xuống 75% rồi 55% nếu máy không theo kịp.

## Sửa và kiểm tra

Dùng Node.js 22.17 trở lên và npm. Không cần Node.js để mở các HTML đã đóng gói.

    npm ci
    npm run build
    npm test
    npx playwright install chromium
    npm run smoke
    npm run branches
    npm run coop

Có thể đặt CHROME_PATH tới Chromium sẵn có. Smoke test tạo lại ảnh chụp và ảnh xem trước. Chỉnh Themes.html cho màn chọn, template.html cho CSS, app.js cho giao diện, rules.js cho luật, world.js cho bàn và chuyển động, stars.cjs cho bảng màu. Sửa shore.js, starlight.js, study.js hoặc classroom.js cho cảnh tương ứng. Sau đó build lại.

Kiểm thử luật bao gồm 36 cặp xúc xắc × 30 ô, tám nhánh theo số người, giới hạn góp, bảo toàn xu, rút hết bộ, vòng chơi và kết thúc. Smoke test kiểm tra ba theme trong Chromium, một lượt 6 + 6, nhật ký, góp xu, đổi lượt và cảnh thắng mô phỏng. Đây là kiểm thử prototype, chưa phải chứng nhận toàn bộ luật hoặc thử nghiệm với trẻ em.

Tài nguyên thẻ từ bộ in EmCoin. Three.js dùng giấy phép MIT và Quicksand dùng SIL OFL 1.1. Giấy phép được nhúng trong các HTML của game.
