// 카드 결제 문자 해석 (롯데·현대·국민, 국내·해외·할부·취소·자동납부). 문자 모양은 실제와 같고 이름·카드번호만 가짜
import assert from "node:assert/strict";
import { parseSms } from "../worker/index.mjs";
const now = new Date("2026-11-27T07:00:00Z"); // 한국 16:00
const p = (t) => parseSms(t, now);
const cases = [
  ["[Web발신]\n현대 M 승인\n홍*동\n43,500원 일시불\n11/20 12:30\n가나다식당\n누적1,234,567원",
    { card: "현대", type: "지출", amount: 43500, currency: "", inst: 0, date: "2026-11-20", time: "12:30", merchant: "가나다식당" }],
  ["[Web발신]\n현대 M 승인\n홍*동\n7,700원 일시불\n11/21 09:15\n(주)샘플상사\n누적1,242,267원",
    { card: "현대", amount: 7700, merchant: "(주)샘플상사", date: "2026-11-21", time: "09:15" }],
  ["[Web발신]\n현대 M 해외승인\n홍*동\nUSD 9.99\n11/21 10:05\nEXAMPLE SHOP",
    { card: "현대", amount: 0, currency: "USD", foreign: 9.99, merchant: "EXAMPLE SHOP", time: "10:05" }],
  ["[Web발신]\n[현대카드] 자동납부 승인 홍*동님\n샘플공사 11월-요금 12,340원",
    { card: "현대", amount: 12340, merchant: "샘플공사 11월-요금", date: "2026-11-27", time: "16:00" }],
  ["[Web발신]\n라마바 고기집 본점\n38,000원  승인\n홍*동 OO롯데카드 1*2*\n일시불 11/19 19:05\n누적 2,000,000원",
    { card: "롯데", amount: 38000, merchant: "라마바 고기집 본점", date: "2026-11-19", time: "19:05" }],
  ["[Web발신]\n(주)테스트페이\n15,000원  승인\n홍*동 OO롯데카드 1*2*\n일시불 11/21 11:11\n누적 2,015,000원",
    { card: "롯데", amount: 15000, merchant: "(주)테스트페이" }],
  ["[Web발신]\nSAMPLE RAMEN\nJPY 1,200 해외승인 홍*동\nOO롯데카드 1*2* 일시불\n11/15 20:00 누적 1,900,000원",
    { card: "롯데", currency: "JPY", foreign: 1200, amount: 0, merchant: "SAMPLE RAMEN", date: "2026-11-15", time: "20:00" }],
  ["제목없음\n[Web발신]\nKB국민카드1234승인\n홍*동님\n9,000원 일시불\n11/18 13:10\n사아자 분식(샘플점)\n누적800,000원",
    { card: "국민", type: "지출", amount: 9000, merchant: "사아자 분식(샘플점)", date: "2026-11-18", time: "13:10" }],
  ["[Web발신]\nKB국민카드1234승인\n홍*동님\n120,000원 05개월\n10/10 10:24\n샘플몰(페이)\n누적500,000원",
    { card: "국민", amount: 120000, inst: 5, merchant: "샘플몰(페이)", date: "2026-10-10" }],
  ["[Web발신]\nKB국민카드1234취소\n홍*동님\n120,000원 05개월\n10/10 10:32\n샘플몰(페이)\n누적380,000원",
    { card: "국민", type: "환불", amount: 120000, merchant: "샘플몰(페이)", time: "10:32" }],
  ["[Web발신]\n현대 네이버 승인\n홍*동\n300,000원 03개월\n09/29 19:24\n샘플약국\n누적3,000,000원",
    { card: "현대", amount: 300000, inst: 3, merchant: "샘플약국", date: "2026-09-29", time: "19:24" }],
  ["[Web발신]\nKB국민카드1234승인\n홍*동님\n1,000,000원 03개월\n11/08 16:57\n샘플파이낸셜 주식\n누적2,000,000원",
    { card: "국민", amount: 1000000, inst: 3, merchant: "샘플파이낸셜 주식", date: "2026-11-08" }],
  ["[Web발신]\n샘플 의원 취소처리\n210,000원\n홍*동 OO롯데카드 1*2*\n일시불 11/26 15:00\n누적 2,000,000원",
    { card: "롯데", type: "환불", amount: 210000, merchant: "샘플 의원", date: "2026-11-26", time: "15:00" }],
  // 현대 취소: 시각 없이 날짜만, 가맹점 이름이 두 줄로 끊김
  ["[Web발신]\n[현대카드] 홍*동님 11/08 샘플\n클리닉 사용 2,750,000원 취소처리\n되었습니다",
    { card: "현대", type: "환불", amount: 2750000, date: "2026-11-08", merchant: "샘플 클리닉" }],
  ["[Web발신]\n[현대카드] 홍*동님 11/08 샘플 클리닉 사용 금액\n2,750,000원 취소처리 되었습니다",
    { card: "현대", type: "환불", amount: 2750000, date: "2026-11-08", merchant: "샘플 클리닉" }],
  // 현대 자동납부: 두 줄 / 한 줄 / 앞에 다른 문구가 붙은 경우
  ["[Web발신]\n[현대카드] 자동납부 승인 홍*동님\n샘플에너지서비스자동이체 17,080원",
    { card: "현대", type: "지출", amount: 17080, merchant: "샘플에너지서비스자동이체" }],
  ["[Web발신]\n[현대카드] 자동납부 승인 홍*동님 샘플에너지서비스자동이체 17,080원",
    { card: "현대", type: "지출", amount: 17080, merchant: "샘플에너지서비스자동이체" }],
  ["[Web발신]\n[현대카드] 자동납부 승인\n홍*동님 샘플에너지서비스자동이체\n17,080원",
    { card: "현대", type: "지출", amount: 17080, merchant: "샘플에너지서비스자동이체" }],
];
for (const [text, want] of cases) {
  const got = p(text);
  for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, `${k} in\n${text}\n→ ${JSON.stringify(got)}`);
}
// 결제 문자가 아니면 null (광고·안내 문자)
assert.equal(p("[Web발신]\n[KB국민카드,할부 안내]\n■ http://m.kbcard.com/a/1"), null);
assert.equal(p("오늘 저녁 승인 났어?"), null);
// 날짜만 있는 취소 문자의 연도 보정 (12월 취소를 1월에 받으면 작년)
assert.equal(parseSms("[Web발신]\n[현대카드] 홍*동님 12/30 샘플\n클리닉 사용 1,000원 취소처리\n되었습니다", new Date("2027-01-01T01:00:00Z")).date, "2026-12-30");
// 12월 결제 문자를 1월에 받으면 작년
assert.equal(parseSms("[Web발신]\nKB국민카드1234승인\n홍*동님\n1,000원 일시불\n12/31 23:59\n편의점\n누적1원", new Date("2027-01-01T01:00:00Z")).date, "2026-12-31");
console.log("SMS OK");
