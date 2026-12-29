# 씨월드고속훼리 예약·취소 UX 개선 시안

**[예약 체험](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/) · [펫 객실 3D 지도](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#pet) · [모의 취소](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cancel) · [개선 보고서 PDF](docs/report.pdf)**

목포에서 제주로 가는 배를 예약할 때, 승객은 객실의 가격뿐 아니라 위치와 주변 시설도 알고 싶습니다. 왕복 중 오는 편만 취소할 때는 가는 편의 객실과 차량이 그대로 남는지 확인해야 합니다. 이 두 상황을 중심으로 예약부터 취소까지 한 화면 흐름으로 구현한 개인 프로젝트입니다.

> 비공식 모의 체험판입니다. 로그인과 실명 입력 없이 가상 승객을 사용합니다. 항차, 잔여석, 운임, 결제와 환불은 예시이며 선사의 실시간 예약 시스템에 연결되지 않습니다.

## 예약할 때 바로 보이는 선택 항목

[개선 보고서 8~10쪽](docs/report.pdf#page=8)에서 하단 버튼 위치와 입력 화면의 변화, 당일 복귀편을 다음 날로 바꾸는 과정을 비교할 수 있습니다.

왕복이라면 가는 날을 고른 뒤 **당일, 1박, 2박, 3박** 중 하나를 누르거나 오는 날을 직접 지정합니다. 당일에 돌아올 배가 없으면 **다음 날 조회**로 다음 일정을 확인할 수 있습니다.

<table>
<tr><th>인원과 추가 선적</th><th>항차 선택 직후의 객실과 요금</th></tr>
<tr><td valign="top"><img width="310" src="docs/images/flow-choices.jpg" alt="승객별 할인과 반려동물, 자전거 수량이 펼쳐진 왕복 예약 화면"></td><td valign="top"><img width="310" src="docs/images/flow-cabins.jpg" alt="퀸제누비아Ⅱ의 일반실, 다인침대, 스위트 요금과 오는 편 선택 버튼"></td></tr>
<tr><td width="50%">하단의 <b>인원·옵션</b>을 누르면 승객별 할인과 반려동물, 자전거, 전동킥보드 수량을 한 화면에서 바꿀 수 있습니다. 수량은 더하기와 빼기 버튼으로 조절하거나 숫자를 눌러 지정합니다.</td><td width="50%">항차를 고르면 객실과 요금이 바로 보입니다. 배정 인원과 예상 결제액을 확인한 뒤 하단의 <b>오는 편 선택</b>으로 이동합니다. 양쪽 배정이 끝나면 같은 자리에 <b>요금 확인</b>이 표시됩니다.</td></tr>
</table>

취소할 항목을 고르고 환불액을 확인한 뒤에도 뒤로가기로 선택을 고칠 수 있습니다. 모의 결제와 취소는 마지막 확인 버튼을 눌러야 완료됩니다.

## 일행과 선적 조건을 함께 확인하기

[시나리오 열기](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cases)에서 **5명 객실 나누기**, **왕복 반려동물**, **화물 선적 제한**을 바로 체험할 수 있습니다.

<table>
<tr><th>다섯 명의 객실 배정</th><th>가는 편에만 반려견 동반</th></tr>
<tr><td valign="top"><img width="310" src="docs/images/check-five.jpg" alt="스위트룸에 4명, 다인침대에 1명이 배정된 화면"></td><td valign="top"><img width="310" src="docs/images/check-pet-round.jpg" alt="퀸제누비아Ⅱ 펫 침대 1세트와 퀸메리 일반실 2명 비교"></td></tr>
<tr><td>객실 두 실과 다인침대 한 자리를 선택하면 배정 인원은 5명입니다. 다인침대 한 자리를 빼면 남은 한 명이 표시됩니다.</td><td>가는 편과 오는 편의 마릿수를 따로 고릅니다. 펫 객실에 배정한 보호자와 동물은 한 항목으로 취소합니다.</td></tr>
<tr><th>부속품이 있는 자전거</th><th>선박별 화물 제한</th></tr>
<tr><td valign="top"><img width="310" src="docs/images/check-bicycle.jpg" alt="자전거 한 대에 캐리어 한 개 추가, 체험용 선적료 5천 원"></td><td valign="top"><img width="310" src="docs/images/check-sm-cargo.jpg" alt="산타모니카 화물차 선적 제한과 여정 수정 버튼"></td></tr>
<tr><td>자전거 수와 캐리어 수를 분리했습니다. 일반·전기자전거, 트레일러 장착 자전거, 전동킥보드를 한 구간씩 조정할 수 있습니다.</td><td>산타모니카에 4.5톤 화물차를 선택하면 선적할 수 없는 이유를 알립니다. 1톤급처럼 공개 안내만으로 구분하기 어려운 경우에는 선사 확인을 안내합니다.</td></tr>
</table>

체험판의 반려동물 배정은 성인 보호자 한 명과 펫 객실·세트·좌석 한 단위당 한 마리로 가정합니다. 실선의 동반 조건과 차량 규격, 운임은 [선사 예약 안내](https://seaferry.co.kr/bbs/content.php?co_id=p201)와 [요금표](https://seaferry.co.kr/bbs/content.php?co_id=p101)를 확인하세요.

## 3D 선박 투어

[![바다 위 퀸제누비아 외관을 구현한 3D 모형](docs/images/model-q1.jpg)](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#tour)

**[선체 회전하기](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#tour)** · **[7층 객실 찾기](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#map)** · **[5층 펫 객실 위치](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#pet)**

<table>
<tr>
<td width="50%"><a href="https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#suite"><img src="docs/images/model-suite.jpg" alt="스위트룸의 침대와 창가 테이블"></a><br><b>스위트룸</b> · 침대와 창가 좌석</td>
<td width="50%"><a href="https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#pet-room"><img src="docs/images/model-pet.jpg" alt="펫 스탠다드 다인침대실의 통로와 이층 침대"></a><br><b>펫 스탠다드</b> · 이층 침대와 통로</td>
</tr>
<tr>
<td width="50%"><img src="docs/images/model-cafe.jpg" alt="선내 카페의 주문대와 좌석 모형"><br><b>선내 카페</b> · 주문대와 테이블</td>
<td width="50%"><a href="https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#map"><img src="docs/images/model-701.jpg" alt="선체 윗부분을 열어 701호와 주변 시설을 표시한 단면도"></a><br><b>7층 단면</b> · 701호와 주변 객실</td>
</tr>
</table>

위 이미지는 Three.js로 구현한 모형을 직접 렌더링한 장면입니다. 선체, 객실과 7층 단면 이미지를 누르면 해당 3D 화면이 열립니다. 실내 가구와 세부 치수는 체험을 위한 예시입니다.

**구현 방법**

선박과 객실은 각각 회전 가능한 3D 장면으로 만들었습니다. 객실을 고르면 해당 층의 좌표를 불러와 단면을 그리고, 주변 시설의 3D 좌표를 화면 위치로 변환합니다. 사용자가 모형을 돌리거나 확대하면 시설 이름과 연결선도 함께 움직입니다. 화면이 좁을 때는 가까운 시설부터 표시하고 나머지는 아래 목록으로 탐색할 수 있습니다.

### 바로 해 볼 수 있는 작업

| 해 보고 싶은 일 | 시작 위치 | 확인할 내용 |
| --- | --- | --- |
| 목포에서 제주까지 왕복 예약 | [예약](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#book) → 왕복 → 항차 조회 | 가는 편 선택 후 하단의 오는 편 선택으로 이동합니다. |
| 반려견과 탈 객실 비교 | [시나리오](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cases) → 반려동물 동반 → 항차 조회 | 체중 조건과 2칸 1세트 요금을 확인하고 3D 위치를 엽니다. |
| 객실 주변 찾기 | [3D 지도](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#map) → 701호 또는 편의점 검색 | 층별 단면에서 가까운 객실이나 시설 이름을 눌러 이동합니다. |
| 오는 편만 취소 | [예시 예약](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cancel) → 오는 편 전체 → 환불액 확인 | 유지할 항목과 공제금을 확인하고 모의 취소를 확정합니다. |
| 예약번호가 조회되지 않는 상황 | [시나리오](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cases) → 조회 경로 불일치 | 발권처와 예약 방식이 다를 때 예시 조건을 다시 적용합니다. |

## 1. 예약 버튼을 화면 아래에 고정한 이유

이전 시안에서는 여정 조건을 모두 입력해도 선박 소개를 지나 화면 아래로 내려가야 조회 버튼이 보였습니다. 왕복 예약에서는 객실 목록이 길어질수록 다음 구간을 찾기도 어려웠습니다.

<table>
  <tr><th>변경 전 · 3차 시안</th><th>변경 후 · 4차 시안</th></tr>
  <tr><td><img width="310" src="docs/images/before.png" alt="기존 시안의 첫 화면. 조회 버튼은 화면 아래에 있다"></td><td><img width="310" src="docs/images/booking.png" alt="개선된 첫 화면. 하단에 노선과 승객 수, 조회 버튼이 보인다"></td></tr>
</table>

- 화살표로 출발 방향을 바꿀 수 있습니다. 편도와 왕복에 따라 필요한 날짜만 표시합니다.
- 일반·차량, 반려동물, 화물·자전거·탁송, 할인·제휴 네 버튼에서 세부 조건을 고릅니다.
- 화면 아래에 현재 여정과 다음 동작을 함께 표시합니다. PC에서는 오른쪽 요약에 항차와 객실, 선적 내역을 남겨 둡니다.
- 객실은 펫 동반 여부와 선택 가능 여부로 거릅니다. 낮은 표시가순으로 정렬할 때도 1인, 1실, 1세트 요금의 차이를 표시합니다.

<details>
<summary>PC의 여정 조건과 오른쪽 요약 보기</summary>

![PC 예약 첫 화면](docs/images/desktop.png)

![노선별 선박의 3D 미리보기와 지도, 실내 바로가기](docs/images/vessels.png)

</details>

### 화면에서 실제로 달라진 점

390 × 844 CSS 픽셀의 Chrome 모바일 화면에서 성인 1명, 목포 출발, 양쪽 첫 항차의 이코노미를 골랐습니다. 숫자는 **각 단계 직후 화면 상단에서 버튼 위쪽까지의 거리**입니다. 844px 이상이면 현재 화면 아래에 있습니다.

| 단계 | 3차 시안 | 4차 시안 |
| --- | ---: | ---: |
| 편도 첫 화면의 항차 조회 | 1,261px | 785px |
| 왕복 전환 후 항차 조회 | 1,342px | 785px |
| 왕복 두 항차 선택 후 요금 확인 | 3,641px | 785px |

두 버전의 시안을 비교한 [측정 기록](docs/mobile-metrics.json)입니다. 실제 선사 사이트의 성능이나 사용자의 예약 완료 시간, 전환율은 측정하지 않았습니다.

### 예약 유형에 맞춰 바뀌는 선적 입력란

‘여객과 차량’을 고르면 차종과 대수가, ‘화물차’를 고르면 톤수와 적재 상태가 표시됩니다. 차량을 선택했다가 다른 예약 유형을 확인하고 돌아와도 입력한 차종과 대수는 유지됩니다.

<table>
  <tr><th>여객과 차량</th><th>화물차</th></tr>
  <tr>
    <td valign="top"><img width="340" src="docs/images/transport-car.png" alt="SUV와 차량 1대 선택"></td>
    <td valign="top"><img width="340" src="docs/images/transport-cargo.png" alt="4.5톤 단축 화물차 1대와 짐이 있는 영차 선택"></td>
  </tr>
  <tr><th>바이크</th><th>내 차만 보내기</th></tr>
  <tr>
    <td valign="top"><img width="340" src="docs/images/transport-motor.png" alt="바이크 배기량 500cc와 1대 선택"></td>
    <td valign="top"><img width="340" src="docs/images/transport-delivery.png" alt="탁송할 승용차 1대와 항구 인계 및 인수 선택"></td>
  </tr>
</table>

<details>
<summary>자전거를 싣거나 차량과 자전거를 함께 예약하는 방법</summary>

<img width="340" src="docs/images/transport-bicycle.png" alt="자전거 2대 선택">

자전거만 싣는 경우 ‘화물·자전거·탁송’에서 ‘자전거’를 선택합니다. 차량도 함께 싣는 경우 ‘여객과 차량’에서 차종과 대수를 고른 뒤 ‘추가 동반·선적’에서 자전거 대수를 바로 지정합니다.
</details>

여정 조건에서 고른 값은 가는 편과 오는 편에 각각 적용됩니다. 항차 선택 후에는 구간별로 차량명과 적재 상태 등을 따로 수정할 수 있습니다. 뒤로 갔다가 같은 조건으로 다시 조회하면 구간별 변경 내역을 유지합니다.

## 2. 긴 목록을 건너뛰는 왕복 예약

<table>
  <tr><th>① 가는 편 객실 배정</th><th>② 오는 편으로 이동</th><th>③ 두 구간 요금 확인</th></tr>
  <tr>
    <td><img width="250" src="docs/images/outbound.png" alt="가는 편 배정 후 35,400원과 오는 편 선택 버튼"></td>
    <td><img width="250" src="docs/images/return-list.png" alt="바로 이동한 오는 편 목록"></td>
    <td><img width="250" src="docs/images/review.png" alt="양쪽 객실 배정 후 예상 결제액 70,800원"></td>
  </tr>
</table>

가는 편을 고르면 하단에 **오는 편 선택**이 나타납니다. 두 항차를 고르면 각 구간으로 돌아갈 수 있고, 같은 자리에서 **요금 확인**으로 진행할 수 있습니다. 차량과 자전거 정보로 바로 이동하는 버튼도 해당 조건일 때 표시합니다.

승객을 여러 객실에 나눠 배정하거나 객실마다 인원을 조정할 수 있습니다. 승객이 남아 있거나 오는 배가 가는 배 도착보다 이르면 해당 문제를 먼저 안내합니다.

<details>
<summary>결제 수단과 예외 처리</summary>

<img src="docs/images/payment.png" width="300" alt="가상 카드, 결제 동의, 테스트 결제 단계">

가상 카드와 가상계좌를 구분합니다. 필수 항목에 동의해야 모의 결제가 가능하고, 응답이 늦으면 상태 확인을 먼저 안내합니다. 시나리오에서 잔여석 변경, 운임 변경, 결제 실패와 지연을 재현할 수 있습니다.

</details>

### 5명이 객실을 나눠 쓰려면

목포 출발, 성인 5명으로 항차를 조회한 뒤 퀸제누비아를 선택합니다. **2인실 2개 + 다인침대 1명**을 누르면 스위트룸 두 개에 네 명, 다인침대에 한 명이 배정됩니다. 다인실을 이용하는 한 명은 일반실로 바꿀 수도 있습니다. 판매 단위와 남은 수량에 맞는 조합만 표시됩니다.

<table>
<tr><th>5명 배정 완료</th><th>객실을 1실 줄여 2명 미배정</th></tr>
<tr><td><img width="300" src="docs/images/group-five.png" alt="2인실 2개와 다인침대 한 자리로 다섯 명 배정"></td><td><img width="300" src="docs/images/group-edit.png" alt="객실을 줄이면 두 명의 남은 인원이 바로 표시되는 화면"></td></tr>
</table>

하단의 구간별 객실 요약을 누르면 배정 영역으로 돌아갑니다. 객실 수와 인원은 각각 조절할 수 있고, 유아는 별도 명단에 포함됩니다. 인원을 모두 배정해야 결제 전 확인 단계로 넘어갑니다.

**휴대폰 뒤로가기**는 3D 투어가 열려 있다면 투어부터 닫고, 예약 화면에서는 명단·결제 → 항차·객실 → 여정 조건 순서로 이동합니다. 같은 탭에서 진행 중인 예약의 입력값을 유지하며, 항로나 항차를 바꾸면 해당 조건에 맞는 객실을 다시 선택해야 합니다.

## 3. 객실 카드에서 3D 단면도까지

<img src="docs/images/pet-card.png" width="345" alt="펫 스탠다드 다인침대실의 판매 단위, 요금, 층과 주변 시설">

퀸제누비아 펫 스탠다드의 **16인 공용실**은 방 전체 정원이고 **2인 1세트**는 판매 단위입니다. 모의 화면에서는 한 명이 탑승해도 하나의 세트로 계산합니다. 객실명과 금액 아래에서 층과 위치를 확인하고, 내부 모형 또는 선사 공개 사진으로 전환할 수 있습니다.

<table>
  <tr><th>5층 펫 플레이룸 옆</th><th>펫 객실 내부 모형</th></tr>
  <tr><td><img width="305" src="docs/images/pet-map.png" alt="퀸제누비아 5층 펫 객실과 주변 시설"></td><td><img width="305" src="docs/images/pet-inside.png" alt="침대와 통로를 살펴보는 펫 객실 모형"></td></tr>
</table>

[객실 개설 안내](https://www.jejube.com/sub.php?PID=07&action=Read&category=&idx=155&page=1&searchText=&searchType=all)와 [선사 층별 안내도](https://seaferry.co.kr/theme/seaferry/page/deck-guide.html?embed=1)를 대조해 퀸제누비아 5층 펫 플레이룸 옆을 표시했습니다. 핀은 대략적인 위치입니다. 확인되지 않은 호수를 임의로 지정하지 않았습니다.

### 무엇을 검색할 수 있나요?

![퀸제누비아 5층 편의점과 가까운 시설을 표시한 단면](docs/images/model-deck.jpg)

- **701호**를 검색하면 퀸제누비아 7층 단면에서 가까운 객실과 VIP 라운지를 볼 수 있습니다.
- **편의점**처럼 일반 명칭으로도 찾습니다. 주변 표지나 목록을 누르면 그 장소가 새 기준점이 됩니다.
- 드래그, 두 손가락 확대, 마우스 휠과 방향키를 지원합니다. 지도를 닫으면 선택한 객실과 인원이 유지됩니다.

![701호 주변을 보여 주는 7층 단면](docs/images/deck.png)

<details>
<summary>편의점 주변과 스위트룸 내부 예시</summary>

![선박 전체에서 7층 701호 위치를 확인하는 3D 투어](docs/images/ship.png)
![5층 편의점 주변](docs/images/store.png)
![스위트룸 3D 모형](docs/images/suite.png)

</details>

| 선박 | 객실·좌석 | 시설 | 선사 사진을 연결한 항목 |
| --- | ---: | ---: | ---: |
| 퀸제누비아 | 12 | 41 | 46 |
| 퀸제누비아Ⅱ | 11 | 15 | 26 |
| 퀸메리 | 13 | 7 | 20 |
| 산타모니카 | 9 | 3 | 12 |
| 합계 | **45** | **66** | **104 / 111** |

위치를 검증하지 못한 선박·공간은 예시 배치임을 표시합니다. 사진은 사용자가 탭을 열 때 선사 사이트에서 불러옵니다. 미디어 아트리움, 아트리움 라운지, 미팅 라운지, 라면 팝업 스토어 라운지, ATM, 장애인 화장실, VIP 라운지는 정확히 일치하는 사진을 확인하지 못해 대체 안내를 제공합니다. 사진과 실제 인테리어는 촬영 시점에 따라 달라질 수 있습니다. 모형은 실제 승선 안내나 비상 대피용 지도가 아닙니다.

## 4. 취소 전에 남는 표와 금액 확인

[모의 취소 열기](https://ferry-booking-lab-1222.fast-squid-5582.chatgpt.site/#cancel)에서 **오는 편 전체**를 선택합니다. 이 예시는 성인 2명, 소아 1명, 차량 1대의 왕복 예약입니다.

<table>
  <tr><th>취소할 항목</th><th>환불액과 유지할 항목</th><th>모의 취소 접수 결과</th></tr>
  <tr><td valign="top"><img width="260" src="docs/images/cancel-select.png" alt="오는 편 네 항목 선택"></td><td valign="top"><img width="260" src="docs/images/refund-slip.png" alt="환불액과 유지 운임"></td><td valign="top"><img width="260" src="docs/images/receipt.png" alt="취소 접수번호와 환불 진행 상태"></td></tr>
</table>

| 계산 항목 | 모의 금액 |
| --- | ---: |
| 최초 왕복 결제액 | 578,800원 |
| 취소 대상인 오는 편 운임 | 187,500원 |
| 예시 공제금 10% | 18,750원 |
| **예상 환불액** | **168,750원** |
| 유지되는 가는 편 운임 | 391,300원 |

취소할 운임에서 공제금을 뺀 금액이 환불액입니다. 가는 편 운임은 그대로 유지됩니다. **모의 취소 확정**을 누르기 전에는 선택을 수정할 수 있습니다. 차량만 남기거나, 방을 취소하고 그 방의 승객을 남긴 경우에는 먼저 수정해야 할 조건을 안내합니다. 취소가 완료된 항목은 다시 취소할 수 없습니다.

<details>
<summary>휴대폰과 PC에서 확인한 취소 전후 전체 화면</summary>

<img src="docs/images/refund.png" width="285" alt="휴대폰 환불 미리보기">
<img src="docs/images/desktop-cancel.png" width="540" alt="PC 취소 선택 내역과 환불 미리보기">

</details>

실제 선사의 환불 가능 여부나 공제율은 이 예시와 다를 수 있습니다. 실제 예약 변경은 [공식 예약 확인·취소 안내](https://www.seaferry.co.kr/bbs/content.php?co_id=p902)를 확인하세요.

## 5. 실행과 검증

- [항차 조합 검사](tests/itineraries.cjs)에서 기존 10,188건을 포함한 15,228건을 점검했습니다. 체험판 기준으로 11,244건은 진행할 수 있고, 3,984건은 선적 제한 또는 별도 확인 대상입니다. 진행 가능한 왕복은 복편을 취소하고 원래 가는 편의 항목과 금액이 유지되는지도 확인합니다.
- [반려동물](tests/pet-checks.cjs) 3,600개 조합과 [산타모니카 4.5톤 화물차](tests/cargo-checks.cjs) 384개 조합, 자전거 수와 부속품에 따른 964가지 금액 계산을 별도로 확인했습니다. 이 수치는 서로 다른 검사 기준이므로 합산하지 않습니다.
- [모바일 주요 흐름](tests/updates.cjs)에서 5인 객실 조합, 구간별 반려동물, 화물 제한, 예약 자동 조회 및 자전거 금액을 확인합니다.


화면은 빌드 단계가 없는 정적 웹 앱입니다. 소스 코드가 있는 폴더에서 아래와 같이 실행한 뒤 [로컬 체험판](http://127.0.0.1:8080/)을 엽니다.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

모의 예약 내역은 현재 브라우저의 로컬 저장소에만 저장됩니다. 다른 기기와 동기화되지 않습니다. 별도 서버 계정과 실제 개인정보, 결제 키는 필요하지 않습니다.

| 구성 | 담당 파일 |
| --- | --- |
| 여정 조건, 운임, 재고, 환불 규칙 | [app.js](dist/app.js), [model.js](dist/model.js), [fleet.js](dist/fleet.js) |
| 차량, 결제, 예약 후 처리 | [vehicles.js](dist/vehicles.js), [checkout.js](dist/checkout.js), [after.js](dist/after.js) |
| 선체와 객실, 편의시설 렌더링 | [exterior.js](dist/exterior.js), [cabin-model.js](dist/cabin-model.js), [spaces.js](dist/spaces.js) |
| 층별 좌표, 검색, 모형과 사진 전환 | [deck-q1.js](dist/deck-q1.js), [deck.js](dist/deck.js), [finder.js](dist/finder.js), [tour.js](dist/tour.js) |
| 수량 조절, 단계 이동, 선택값 복원 | [flow.js](dist/flow.js), [flow.css](dist/flow.css) |
| 모바일 버튼과 화면 구성 | [journey.css](dist/journey.css), [style.css](dist/style.css) |

자동 검증에는 Node.js와 Playwright를 사용합니다. Chromium을 설치하거나 환경 변수 `CHROME_PATH`에 Chrome 실행 경로를 지정합니다.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/regression.cjs
node tests/responsive.cjs
node tests/tour-back.cjs
node tests/booking-back.cjs
node tests/transport.cjs
node tests/flow.cjs
```

- [예약·취소 검증](tests/regression.cjs)에서 편도와 왕복, 차량, 반려동물, 결제 오류, 취소 제한 등 49개 시나리오를 통과했습니다.
- [단계 이동 검증](tests/flow.cjs)에서 당일 왕복 제한, 다음 날 조회, 객실 선택, 결제 동의, 취소 화면의 뒤로가기와 중복 취소 방지를 확인했습니다.
- [선적 검증](tests/transport.cjs)에서 차량 2대, 화물차, 바이크, 탁송, 자전거의 입력란과 모의 요금, 뒤로가기와 유형 전환을 확인했습니다.
- [화면 검증](tests/responsive.cjs)에서 320×640, 390×844, 768×1024, 1366×768 크기로 58개 화면 상태와 55회 조작을 확인했습니다. `FERRY_QA_METRICS=1`을 지정하면 모바일 버튼 위치를 출력합니다.
- 브라우저 자동화로 측정한 결과입니다. 실제 여객선 고객 대상의 사용자 조사, iOS·Android 실물 기기 시험, 선사 운영 시스템 연동은 별도 검증이 필요합니다.

## 참고 자료와 사용 범위

[선사 예약 유형](https://www.seaferry.co.kr/bbs/content.php?co_id=p201) · [예약 조회·취소](https://www.seaferry.co.kr/bbs/content.php?co_id=p902) · [퀸제누비아 소개](https://seaferry.co.kr/bbs/content.php?co_id=p301&device=mobile) · [선사 안내도](https://seaferry.co.kr/theme/seaferry/page/deck-guide.html?embed=1) · [퀸제누비아Ⅱ VR](https://seaferry.co.kr/vr/vr1/index.html) · [산타모니카 VR](https://seaferry.co.kr/vr3/vr1/index.html)

README와 보고서 이미지는 이 프로젝트를 실행해 캡처한 화면입니다. 선사 명칭과 원본 사진의 권리는 각 권리자에게 있습니다. 3D 렌더링에는 [Three.js와 동봉된 MIT 라이선스](dist/three-license.txt)를 사용했습니다.

**[14쪽 보고서 열기](docs/report.pdf)** · [편집용 HTML](docs/report.html) · [화면 측정 기록](docs/mobile-metrics.json)
