// ============================================
// 이 코드를 Google Apps Script에 붙여넣으세요!
// (스프레드시트 > 확장 프로그램 > Apps Script)
// ============================================

function doPost(e) {
  try {
    // 스프레드시트 열기 (현재 스프레드시트)
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    // POST 데이터 파싱
    var data = JSON.parse(e.postData.contents);

    // 새 행에 데이터 추가
    sheet.appendRow([
      data.orderNumber,        // 주문번호
      data.createdAt,          // 주문일시
      data.status,             // 주문상태
      data.senderName,         // 보내는분
      data.senderPhone,        // 보내는분 연락처
      data.recipientName,      // 받는분
      data.recipientPhone,     // 받는분 연락처
      data.postalCode,         // 우편번호
      data.address,            // 주소
      data.addressDetail,      // 상세주소
      data.items,              // 주문상품
      data.totalPrice          // 총금액
    ]);

    // 성공 응답
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, message: '저장 완료' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    // 에러 응답
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// GET 요청 처리 (테스트용)
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ success: true, message: '연결 성공!' }))
    .setMimeType(ContentService.MimeType.JSON);
}


// ============================================
// 설정 방법:
// ============================================
//
// 1. 위 코드를 Google Apps Script에 붙여넣기
//
// 2. 저장 (Ctrl + S)
//
// 3. 배포하기:
//    - 오른쪽 상단 "배포" 버튼 클릭
//    - "새 배포" 선택
//    - 유형: "웹 앱" 선택
//    - 설명: "주문 폼 연동"
//    - 실행 주체: "나"
//    - 액세스 권한: "모든 사용자" (⚠️ 중요!)
//    - "배포" 클릭
//
// 4. 권한 승인:
//    - "액세스 승인" 클릭
//    - 본인 Google 계정 선택
//    - "고급" 클릭 → "프로젝트명(안전하지 않음)으로 이동"
//    - "허용" 클릭
//
// 5. 웹 앱 URL 복사:
//    - 배포 완료 후 나오는 URL 복사
//    - 예: https://script.google.com/macros/s/ABC...XYZ/exec
//
// 6. script.js 파일 수정:
//    - CONFIG.googleSheetUrl에 복사한 URL 붙여넣기
//
// ============================================
