# 의왕월암 A3 웹 모델하우스 작업 현황

이 문서는 `main`의 [6b1d25b](https://github.com/cheezeHwang/wolam-a3/commit/6b1d25be0a584114dda05b17ef780adb7a72efea)에서 분기한 `feature` 작업본을 기준으로 한다. 실사화와 모바일 최적화를 적용한 시점의 기록이다. **TV·거울의 실시간 반사는 제거했고, A·B형 실내 치수와 구조는 단위세대 도면과 대조를 마쳤다(2026-12-21).** 실기기 화면·성능 확인과 공개 사이트 배포는 아직 하지 않았다. 이번 저장 범위에서 공개 사이트 배포는 제외했다.

## 다음 작업

### 1. TV·거울을 볼 때 생기는 지연

실시간 반사 모듈과 호출부·렌더 타깃·전용 플래그를 완전 제거했다(2026-12-21). 거울·TV 본체와 기존 정적 재질의 환경맵 광택은 유지했다. 아래 성능표는 제거 전 측정값이며, 제거 후 실기기 첫 표시·회전 성능은 아직 측정하지 않았다.

- [ ] 같은 세대·시점·해상도·조명에서 제거 후 첫 표시 시간, 회전 중 프레임 시간, 옵션 전환 시간을 실기기로 측정한다. 거실 TV, 냉장고 유리, 현관 신발장, 욕실 거울, 화장대의 정적 광택을 각각 눈으로 확인한다.
- [x] **실시간 반사를 제거했다.** 거울과 TV 본체를 유지하고 기존 재질의 정적 환경맵 광택을 사용한다. 스펙에 없던 임시 광택 수치는 도입하지 않았다.
- [x] [interior-session.js](./interior-session.js)의 반사용 렌더 타깃과 셰이더 패치를 정리했다. 소스·배포본에서 반사 관련 심볼 잔존 0건을 확인했고, 보조 카메라 렌더·반사용 버퍼 할당 코드 자체가 없다. 다른 재질·조명·그림자·해상도는 변경하지 않았다.

기존 시험에서 반사 카메라의 투영을 바꾸면 TV에 비치는 일부 픽셀이 달라졌다. 반사 영역만 좁힌 시험에서는 캔버스 5장이 일치했지만 첫 표시가 두 화면 크기에서 각각 약 8%, 9% 느려졌다. 두 실험 모두 이 브랜치에 넣지 않았다.

### 2. A·B형 실내 치수와 구조 교정

검토 자료는 2023년 7월 LH 의왕월암 A-3BL 단위세대 합본의 확장형·확장기본형과 동별 구조 도면이다. 아래 수치는 [shell.js](./shell.js)의 현재 모델 외곽 기준값이다. 방 안의 마감면 사이 거리나 도면 대조를 마친 확정 치수로 사용하지 않는다.

| 타입 | 단위세대 PDF 쪽 | 현재 모델 폭 × 최대 깊이 | 확인용 세대 |
| --- | --- | --- | --- |
| 55A1 | 9–10 | 12,720 × 8,140 mm | 306동 1001호 |
| 55A2 | 84–85 | 12,720 × 8,140 mm | 301동 1001호 |
| 55B1 | 132–133 | 14,710 × 7,265 mm | 306동 1002호 |
| 55B2 | 176–177 | 14,710 × 7,240 mm | 301동 1003호 |
| 55A-H | 57–58 | 12,720 × 8,140 mm | 평면도에서 대표 타입 선택 |

- [x] 도면의 기준선과 벽 두께를 확인하고 거실·주방·침실별 마감면 사이 폭과 깊이, 복도 유효 폭, 창턱 높이를 mm 단위로 대조한다. 도면값, 기존 모델값, 수정값, 근거 쪽수를 함께 기록한다.
- [x] A형의 현관·신발장·중문과 팬트리 세 구성을 확인했다. 기본형은 현관, 분할 확장형은 현관과 복도, 통합 확장형은 복도에서 출입한다. 통합 확장형의 현관 쪽은 추가 신발장이다.
- [x] B형의 현관 팬트리 입구, 거실과 침실 순서, 욕실 출입구, 주방 측창, 발코니와 실외기실 경계를 확인했다. A1·A2 및 B1·B2 차이와 좌우 반전도 대조했다.
- [x] [plan.js](./plan.js)의 2D 평면, [shell.js](./shell.js)의 공용 벽과 개구부, [interior.js](./interior.js)의 카메라·이동 경계, [pantry.js](./pantry.js)의 수납 구성을 맞춘다. 평면이 맞는데 넓이나 깊이가 다르게 보이면 카메라 높이와 화각도 확인한다.
- [x] 사용자 지적 재검증(2026-12-21): B1·B2 거실 치수는 도면과 일치했고, 크기 체감 차이는 실사화/3D 카메라 시점·화각 차이와 3D 가구 비균일 스케일이 원인이었다. 두 모드 거실 초기 시점을 통일하고 가구 스케일을 균일하게 수정했다. 침실2 책상이 문 앞을 막던 배치는 반대쪽 벽으로 이동해 문 전폭을 확보했다. 배포본(분할 빌드·오프라인 HTML·ZIP)을 최신 소스로 재생성했다.
- [x] GPT 동작·도면 검수(6.2 Sol High) 반영(2026-12-21): 거실 폭 체인 3,885는 기준선 간 치수(체인 합계=전체 폭 14,710, 모델 기준선 x8.62→12.505)로, 마감면 유효폭 3,760과의 125mm 차이는 좌측 간막이벽 절반 100mm+우측 벽 마감 25mm이며 모델 오류가 아님을 확인했다. 거실 초기 카메라를 500mm 후퇴시키고 소파·거실 중심 방향으로 조정, 세로 화면 FOV 보정을 실사화/3D 동일하게 통일했다. B형 아일랜드를 주방 쪽으로 550mm 이동해 카우치와의 겹침을 해소했다(수정 후 이격 약 340mm). 액자는 실사화 1,600×680mm 유지·소파 중심 정렬·하단 간격 약 200mm로 낮추고, 3D 액자·소파/카우치 외곽을 실사화와 통일했다. 배포본 재생성 완료, 실기기 육안 확인은 남아 있다.
- [ ] 도면과 같은 방향의 위에서 본 화면 겹침 검토와 실사화/3D 전환·옵션 토글 시 벽·창·문 위치, 가구 간섭, 이동 범위, 일조 기준의 실기기 확인은 남아 있다.

## 완료한 작업

| 구분 | 현재 구현 |
| --- | --- |
| 세대 선택 | 301–308동의 동·층·호수에 따라 타입과 방향을 선택한다. 55A-H는 공급표에서 개별 호수를 구분할 수 없어 대표 타입으로 제공한다. |
| 실내 | 거실·주방·침실·욕실·현관·수납공간과 부속 공간에 실사화 재질과 조명을 적용했다. 실사화와 3D를 전환해도 보고 있던 방과 시점, 옵션을 유지한다. |
| 옵션 | 주방 기본형·상판 확장형, 냉장고와 유상 수납장, 아일랜드, 현관 팬트리, 붙박이장, 침실 통합, 거실 조명과 실링팬을 연결했다. 타입별 선택 범위가 다르며 실링팬은 우물천장에서만 설치할 수 있다. |
| 창밖·일조 | 동·층·창 방향과 날짜·시각에 따라 왕송호수 방향의 조망과 직사광을 추정한다. 디에트르 반영 여부를 바꿀 수 있다. 하루 그래프는 일조 패널을 열 때 계산한다. |
| 단지·이동 | 단지 도로와 녹지, 주변 지형과 시설, 드론 뷰, 소방차, 신호 연동 차량·보행자를 구현했다. 지하주차장은 요청에 따라 범위에서 제외했다. |
| 모바일 | 화면별 코드 로딩, 실내 그래픽 자원 재사용, 반복 도형 묶음 처리, 보이지 않는 지형·수목 제외, 사용하지 않는 그래픽 버퍼 회수를 적용했다. 작은 가로 화면에서 세대 선택과 실내 도구가 겹치거나 잘리는 문제를 수정했다. |

## 검증 결과

아래는 실사화 도입 후 **성능 최적화 직전과 직후**를 비교한 기록이다. 첫 표시 및 옵션 시간은 Chromium 소프트웨어 렌더러에서 480 × 330, DPR 1, 고화질, 움직임 정지 조건으로 각각 한 번 측정했다. 다운로드는 캐시가 없는 상태의 응답 본문 합계다. 휴대폰 실기 성능은 별도로 확인해야 한다.

| 측정 항목 | 최적화 전 | 최적화 후 |
| --- | ---: | ---: |
| 홈 화면 다운로드 | 2.19 MB | 1.06 MB |
| 모바일 실사화 직접 진입 다운로드 | 2.09 MB | 1.38 MB |
| 첫 실사화 화면 표시 | 41.69초 | 39.56초 |
| 거실 시점에서 아일랜드 옵션 변경 | 39.12초 | 8.18초 |
| 옵션 변경 시 그래픽 버퍼 전송 | 37.03 MB | 10.05 MB |
| 메모리 정리 후 자바스크립트 힙 | 29.03 MiB | 20.77 MiB |

- 거실 첫 캔버스와 3D 단지 비교 화면은 픽셀이 일치했다. 드론 전체 화면은 210,600픽셀 중 3픽셀이 달랐고 색상 채널 차이는 최대 3/255였다.
- 일조·조망 계산 결과 504건과 12개 차선 차량 208대의 이동 데이터가 최적화 전후 일치했다. 실제 단지의 일조나 교통량을 실측한 결과와 비교한 것은 아니다.
- 오프라인 HTML에서 평면 5종, 3D 실내, 실사화 전환, 일조 차트, 세대 옵션과 움직임 설정을 확인했다. 외부 요청과 브라우저 오류는 발생하지 않았다.
- 실제 휴대폰에서는 같은 동·호와 옵션을 선택하고 **화질 및 성능 → 10초 측정**을 사용한다. 첫 표시 시간과 첫 시점 전환 지연은 FPS와 구분해 기록한다.

## 실행 파일과 확인 방법

저장소 루트에서 `python -m http.server 3000 --bind 127.0.0.1`을 실행한 뒤 아래 경로를 연다. 실내와 3D 단지를 보려면 WebGL 2가 필요하다.

| 경로 | 용도 |
| --- | --- |
| [index.html](./index.html) | 편집 가능한 소스 모듈을 직접 불러온다. |
| [preview.html](./preview.html)과 [modules/](./modules/) | 모바일 테스트에 사용한 분할 빌드다. `/preview.html#photo`, `#sun`, `#a3`, `#drone`으로 각 화면을 확인한다. |
| [wolam-a3.html](./wolam-a3.html) | 오프라인 단일 파일이다. |
| [wolam-a3.zip](./wolam-a3.zip) | 앱 소스와 실행 안내를 담은 배포용 압축 파일이다. |

소스를 수정한 뒤에는 분할 빌드와 오프라인 HTML, 소스 ZIP도 갱신해야 한다. 원본 설계도와 촬영 영상은 저장소에 포함하지 않았다. 모델링 근거와 사용 조건은 [README](./README.md)와 [라이선스](./LICENSE.txt)에 정리했다.

## 2026-12-21 대조 기록 (작업 2)

단위세대 합본 확장형·확장기본형 쪽수(A1 9–10, A-H 57–58, A2 84–85, B1 132–133, B2 176–177)와 대조한 결과, 외곽·실 폭·깊이 치수 체인, 개구부 폭, 욕실·현관 바닥 레벨, 팬트리 구성, 실 순서와 출입구 위치가 현재 모델과 일치해 치수 코드 교정은 없었다. 창턱 높이(침실 창 하단 1,000mm 모델값)와 복도 유효 폭은 해당 쪽수만으로 확정할 수 없어 확인 불가로 남겼다. 상세 대조표는 저장소 밖 내부 검수 페이지에 기록했다.

## 2026-12-21 도면 원본 전파 후 재검수·배포본 재생성

도면 원본을 AI 팀 내 공유 허용(GitHub·배포본 포함 금지)으로 규칙을 개정하고, GPT(6.2 Sol High) 전체 재검수와 Gemini(Helium High) 수정 스펙을 받아 로컬 재확인 후 적용했다. B 거실 마감면 유효폭 3,650mm, B 소파 약 2,120mm, 3D 가구 scale=1, A 침실1 창호 -100mm, 우물천장 깊이 A 2,270/B 2,170mm, 실사화/3D 카메라 통일을 반영했다. 창턱안·아일랜드 원복·발코니 -30 경계는 근거 부족으로 미적용이다. 배포본(modules/ 분할 빌드, preview.html, wolam-a3.html 3,416,963 bytes, wolam-a3.zip 80개 파일)을 재생성했고, 소스 JS 65개·번들 문법, 반사 심볼 잔존 0건, 로컬 서버 200 응답, 도면 PDF/이미지 미포함을 확인했다. 실기기 육안·성능 확인은 남아 있다.

## 2026-12-21 Gemini 패치 기계 적용·배포본 재생성

Gemini(메인 개발자)가 작성한 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js에 B 후면 깊이 상수(bRear: B1 6,465/B2 6,310mm)와 거실 구조·마감면 상수(좌측 구조 8.72, 마감 +15mm, 마감 유효폭 3,650mm, 우측 구조 +12mm)를 도입해 footprint·후면 벽·우물천장 중심을 상수 기준으로 교체했고, living.js 소파벽(12.397)·reveal, decor.js 3D 라운지 bounds(8.735–12.397), photo-lounge.js 좌우 경계·centerX·sofaBack(12.385)·소파 AABB 측정(updateMatrixWorld 후 precise setFromObject)을 패치대로 반영했다. 검증: 소스 JS 67개 문법 통과, 반사 심볼 잔존 0건(소스·배포본), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-G7N533BQ, interior-SNJ52NQA, site-52BGAQ2A, chunk 3개)와 preview.html, wolam-a3.html 3,417,675 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함 확인). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 2차 패치 기계 적용·배포본 재생성

Gemini(메인 개발자) 2차 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. living.js: 3D 소파 메쉬를 sofaGroup으로 분리해 AABB 높이 811mm(실사화와 동일)로 스케일, 액자 1,600×680mm·aura 2,295×1,230mm로 통일. plan.js: 2D 평면도 침실1 창호 시작 위치를 A2만 41, 그 외 46으로 분기. blocker는 obstacles 배열에만 기록하고 furniture에 메쉬를 추가하지 않음을 확인했다(interior.js). 검증: 소스 JS 65개·번들 6개 문법 통과, 반사 심볼 잔존 0건, 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-THN2KY2P, interior-WW4PLP7W, site-52BGAQ2A, chunk 3개; 미변경 청크 해시 기존 일치 확인)와 preview.html, wolam-a3.html, wolam-a3.zip(80개 파일, 도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 안 A 패치 기계 적용·배포본 재생성

도면 상충(B 거실 폭: 2023.01 건축 평면도 p.132/176의 3,600mm vs 2022.10 인테리어 입면·천장 p.139/147/183/191의 3,650mm)에 대해 KIM이 안 A(2023 평면도 3,600mm 기준 통일)를 선택했고, Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: 마감면 상수(bLivingLeftFinish/bLivingRightFinish) 제거, bLivingRightStruct=bLivingLeftStruct+3.60(8.72→12.32), B 침실1 창호 개구부 [.80,3.20]→[.70,3.10], 우물천장 tw/td 분리 후 tx=B 구조 중심(10.52), tz=B frontT+.86+td/2(frontT 동일 스코프 확인). living.js 소파벽 12.397→12.32, photo-lounge.js right 12.397→12.32·sofaBack 12.385→12.308, decor.js 라운지 bounds 8.735–12.397→8.72–12.32, plan.js bPlan windowLine 46→36·477→471. 검증: 소스 JS 65개·번들 6개 문법 통과, 반사 심볼 잔존 0건(소스·배포본), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-TQEV5W6D, interior-WTIXH6LD, site-52BGAQ2A, chunk 3개; 구 main-THN2KY2P·interior-WW4PLP7W 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,823 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: B 침실1 창호 개구부 [.70,3.10]→[.80,3.20]. living.js: 소파 그룹 바닥 기준 위치(.009-sofaBounds.min.y*sofaSy), 액자 높이 artY 1.30→1.27, aura fillRect(42,38,428,180)·PlaneGeometry(1.91,.96). plan.js: bPlan rear B2 42→50, 주방 뱅크 y B2 55 분기, 아일랜드 y 152→130.5, 벽·voids·드레스룸·주방 B2 분기, 거실 lounge transform 교체, 침실1 windowLine 36→41. 검증: 소스·번들 JS 71개 문법 통과, 반사 심볼 잔존 0건, planSVG 5종 출력 확인(B형 lounge transform 반영), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-WSRF3FOT, interior-BHOYVUBE, site-52BGAQ2A, chunk 3개; 구 main-TQEV5W6D·interior-WTIXH6LD 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,934 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 2 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: 기준축(100+3,600+185=3,885, 8.62..12.505)·우물천장 주석 보강(코드 불변). photo-lounge.js: artworkHaloTexture(THREE)·artworkHaloMaterial(THREE,map) 공용 함수 export(640×320, dx267·dy112·r47·alpha158), halo 생성·재질을 공용 함수로 교체. living.js: 공용 함수 import, B 팔걸이 -3.93→-3.81+sofaOffset, aura 512 canvas/shadowBlur/opacity .75 블록을 공용 함수 호출로 교체. plan.js: bPlan 벽 M636.7/M643/M633.2 분기, 거실 H639→H633, 발코니 door y를 balconyY로 연동. 검증: 소스·번들 JS 문법 통과, 반사 심볼 잔존 0건, planSVG 5종 출력 확인(B형 636.7·H633 반영), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-Q4LPCEW7, interior-2DGUB5AT, site-52BGAQ2A, chunk 3개; 구 main-WSRF3FOT·interior-BHOYVUBE 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,854 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 3 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: B1(variant=false) 발코니 단올림 구역 wet [13.605,width,1.775,2.52,-.03]을 B 배열 앞에 추가, B 침실2(index 1; 기존 침실1 오기 정정, 근거 I p.141/185) 창호 개구부를 variant 분기(B2 [4.20,5.70,1] 유지, B1 [4.20,5.70,1.2,2.3])했다. 이후 후속 패치 5에서 침실3(index 2, 근거 I p.142/186)도 포함해 B1/B2 침실2·3 모두 창턱 1,200~상단 2,300mm로 공통화됐다. 검증: 소스·번들 JS 문법 통과, 반사 심볼 잔존 0건, 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-SI7IV2YD, interior-IOSJP6NS, site-XWKNAM3W, chunk-IJUPF3R2/IEOEYVST/UOVWUZUR; 구 main-Q4LPCEW7·interior-2DGUB5AT·site-52BGAQ2A·chunk-Y7YIOWK4 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,911 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 4 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: 발코니 단올림 wet [13.605,width,1.775,2.52,-.03]의 variant 분기를 제거해 B 공통 적용, rect(13.59,14.45,1.72,2.48) 줄 제거. plan.js: bPlan 벽 M643 374V${balconyY} 세그먼트 제거. 검증: 소스·번들 JS 문법 통과, 반사 심볼 잔존 0건, 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-2LO6NLCP, interior-EFCPX7QP, site-3JSUDMTI, chunk-Y7YIOWK4/IEOEYVST/UOVWUZUR; 구 main-SI7IV2YD·interior-IOSJP6NS·site-XWKNAM3W·chunk-IJUPF3R2 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,863 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 5 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: 발코니 단올림 wet [13.605,width,1.775,2.52,-.03]→[13.60,width,1.42,2.52,-.03], B 침실2·3 창호 개구부 variant 분기 제거([4.20,5.70,1.2,2.3],[6.87,8.07,1.2,2.3] 공통), rect(13.59,14.45,1.72,2.48) 복구 삽입. plan.js: bPlan walls에서 M636.7 374V${balconyY-3.5} 제거, thickWalls:`M637.8 374V${balconyY-3.5}` 추가, planSVG에서 walls 뒤 thickWalls를 선폭 9.25로 렌더링. 검증: 소스·번들 JS 71개 문법 통과, 반사 심볼 잔존 0건, planSVG 5종 출력 확인(B형 637.8 반영·636.7 제거), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-KKF6WXGG, interior-4YMKGIAO, site-3JSUDMTI, chunk-Y7YIOWK4/IEOEYVST/UOVWUZUR; 구 main-2LO6NLCP·interior-EFCPX7QP 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,417,941 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 6 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: livingDatumB 상수 도입(bRear 분리, bLivingLeft/RightStruct=datum 값), return에 livingDatumB·trayRearTargetZ 추가. plan.js: bPlan에 k/toX/toY/livingDatumB 헬퍼, walls M633.2→M${livingRightX}, thickWalls M637.8→M${livingWallCenterX}, thickWallStroke/livingRearY 추가, 거실 H633→H${livingRightX}, 렌더링 stroke layout.thickWallStroke||9.25. 검증: 소스·번들 JS 문법 통과, 반사 심볼 잔존 0건, planSVG 5종 출력 확인(B형 637.8·633.2 반영), 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-XR2J4MHE, interior-DJGSAWRD, site-3MPAMXUT, chunk-IOTH6MAJ/IEOEYVST/UOVWUZUR; 구 main-KKF6WXGG·interior-4YMKGIAO·site-3JSUDMTI·chunk-Y7YIOWK4 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,418,558 bytes, wolam-a3.zip 80개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 후속 패치 7 기계 적용·배포본 재생성

Gemini 패치를 Muse가 임의 수정 없이 기계적으로 적용했다. shell.js: livingDatumB에 rearZ:bRear 추가, along(8.62→livingDatumB.axisLeft), 거실 우측 벽 rect +.18→+livingDatumB.wallThickness, return livingDatumB/trayRearTargetZ를 B 분기(null)로 변경. plan.js: livingDatumB에 rearZ:b2?6.31:6.465 추가, livingRearY=toY(2.52)→toY(livingDatumB.rearZ). entry.js: B형 실사화 타일에 단올림 구역 tiledFloor(13.60–14.45, 1.42–1.72, -.03)와 분리대 box(.85,.045,.04,14.025,-.0525,1.42,finishes.trim) 추가. WORK_STATUS.md 후속 패치 3 기록의 침실1 오기를 침실2(index 1, 근거 I p.141/185)로 정정. 검증: 소스·번들 JS 71개 문법 통과, 반사 심볼 잔존 0건, planSVG 5종 출력 확인, 로컬 서버 주요 경로 200. 배포본 재생성: modules/ 분할 빌드(main-K3AEG4DL, interior-OSL2XGHP, site-3JSUDMTI, chunk-Y7YIOWK4/IEOEYVST/UOVWUZUR; 구 main-XR2J4MHE·interior-DJGSAWRD·site-3MPAMXUT·chunk-IOTH6MAJ 제거 — 원격에서도 삭제 필요)와 preview.html, wolam-a3.html 3,418,705 bytes, wolam-a3.zip 80개 파일 2,088,735 bytes(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Claude 직접 수정·검토 (datum 단일 원천화)

KIM 지시로 소스코드 수정·검토를 Claude(Muse 내부 에이전트)가 직접 수행하고 Gemini는 대기한다. 신규 datum.js에 LIVING_DATUM_B(axis 8.62..12.505, 구조면 8.72..12.32=3,600, 벽두께 .18, 마감면 8.735..12.308, 개구 9.17..11.87, trayRearTargetZ 3.465)와 SHAFT_B(13.59..14.45, 1.72..2.48)를 단일 원천으로 export하고, shell.js/plan.js의 중복 선언을 제거해 import로 교체했다(rearZ는 variant별 B1 6.465/B2 6.310을 spread로 추가). B 전용 리터럴을 datum 참조로 교체: shell.js cuts·개구·AD/PD 샤프트 rect, living.js 미디어월 wall/sofaWall, photo-lounge.js left/right/sofaBack, decor.js 라운지 bounds. A타입 맥락의 동일 수치(interior.js A 발코니 카메라 8.62 등)와 아이콘 경로는 건드리지 않았다. 좌표값 자체는 불변이다.

plan.js 정합: 축 tick/widthMarks를 axisStops[0,3.5,6.36,axisLeft,axisRight,14.71]에서 산출(라벨 3,500/2,860/2,260/3,885/2,205 불변, tick 위치 최대 -6mm), 샤프트 void를 SHAFT_B 투영으로 교체([698,251,52,40]→[698.4,246.5,44.2,39.1]px), 거실 polygon 좌측을 구조면 의미로 명시해 447→448.2px(+23mm, 우측 구조면과 정합), 거실 창호 windowLine·라운지 transform도 datum 산출로 교체했다.

보류(도면 확정 전 임의 변경 금지): 발코니 단올림 경계(P0-2)는 해칭 경계 치수가 도면에 명시되지 않아 현행 추정 경계(z=1.42)를 유지한다. 우물천장 후면 ALIGN(P1-4)은 trayRearTargetZ 3.465와 도면 ALIGN 3.430의 35mm 편차 기준면이 확정되지 않아 현상을 유지한다.

검증: 소스 66개+번들 6개 node --check 통과, 반사 심볼 0건, planSVG 5종 출력, 로컬 서버 주요 경로 200. datum을 임시로 +100mm 이동시켜 3D(tx 10.52→10.62, 우측 벽 중심 12.41→12.51)·2D(거실 polygon 448.2→453.3px)·가구 bounds(batch ox 7.71→7.81, obstacle 12.32→12.42) 동반 이동을 CPU로 확인한 뒤 원복해 해시 일치를 확인했다. 기존 통과 수치(구조폭 3,600, 창턱 1,200~2,300, 소파 B 2,080/A 2,160, 아일랜드 이격 610) 불변. 배포본 재생성: modules/(main-NT4KUJ3E, interior-KSLGSXNT, site-3JSUDMTI, chunk-BGE5Q4L4/UOVWUZUR/Y7YIOWK4; 구 main-K3AEG4DL·interior-OSL2XGHP·chunk-IEOEYVST 제거 — 원격에서도 삭제 필요), preview.html, wolam-a3.html 3,419,051 bytes, wolam-a3.zip 81개 파일(datum.js 추가로 80→81, 도면 PDF 미포함, 전수 해시 일치). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Claude 직접 수정 (GPT e74de36 재검수 후속)

P0-1 2D 소파 transform 회귀 수정: plan.js 거실 가구 문자열이 작은따옴표라 `${toX(livingDatumB.finishRight)}`가 보간되지 않던 것을 백틱 템플릿으로 교체. B1/B2 planSVG에서 translate(632.6 238.8) scale(-1.154 .922) 숫자화 확인(거실 polygon 448.2..633.2px 내부), 미보간 리터럴 0건. 수치 변경 없음(종전 정상값 632.6 복원).

P0-3 datum 독립 필드 연동(수치 불변 범위): decor.js 라운지 bounds 앵커를 rightStruct→finishRight로 교체하고 authored 우단 4.61→4.598로 보정해 batch ox 7.71 불변(finishRight 단독 변경 시 3D 소파 동반 이동). photo-lounge.js centerX의 right-.012를 finishRight 참조로 교체(12.308 동일). shell.js 거실 좌벽 중심을 axisLeft→leftStruct-.10으로 교체(8.62 동일, leftStruct 단독 변경 시 벽 동반 이동). plan.js 2D 좌벽 M443을 toX(axisLeft)=443.0 산출로 교체. shell.js 샤프트 인접 rect/across의 14.45 리터럴 5곳을 SHAFT_B.x1로, entry.js -30 타일/분리대의 13.60/14.45/1.72/14.025를 SHAFT_B 산출로 교체(전부 동일값).

보류 사유 재확인(로컬 도면 추출본 p147/p148 검독): 발코니 단올림은 p148에 1,740=895+845, 샤프트측 깊이 695, FL-75/단차 45·분리대 40이 확인되나 꺾인 해칭 경계의 모델 원점·마감면 XZ 매핑이 확정되지 않아 현행 추정 경계(z=1.42, 노출 0.255㎡) 유지. 우물천장은 p147에 전면 160+700=860, 폭 2,450(양측 600, 실내폭 3,650 기준), 깊이 B1 2,170이 확인되나 ALIGN 후면 3,430의 기준면(구조/마감, 전면 frontT 기준)이 확정되지 않아 후면 3,465 유지(편차 35mm). 임의 변경 금지.

WORK_STATUS 창턱 근거는 GPT 검수에서 통과(I p141/185 침실2 index1, p142/186 침실3 index2, 창턱 1,200~상단 2,300)라 추가 보강 없음.

검증: 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, planSVG 5종 출력·B 소파 위치 확인, 로컬 서버 주요 경로 200, 기존 통과 수치(구조폭 3,600, 소파 B 2,080/A 2,160, 아일랜드 이격 610, 창턱 1,200) 불변. 배포본 재생성: modules/(main-UY6CXBNP, interior-K5S2OQXB, site-3JSUDMTI, chunk-BGE5Q4L4/UOVWUZUR/Y7YIOWK4; 구 main-NT4KUJ3E·interior-KSLGSXNT 제거 — 원격에서도 삭제 필요), preview.html, wolam-a3.html, wolam-a3.zip 81개 파일(도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 실사화 로딩 패치 적용·배포본 재생성

KIM 지시로 메인 코딩을 Gemini로 되돌리고, 실사화 페이지 진입 로딩 최소화(목표 2초)만 검증 대상으로 삼았다(GPT 검토 생략). Gemini 패치 항목을 적용했다: photo-lighting.js buildApertureData/buildLampData 유니폼 배열화(창호 16·램프 12 고정, customProgramCacheKey에서 signature 제거해 프로그램 공유), createFixtureLighting fixedSlots(6 고정)+refresh 캐시, photo-batching.js mergeBoxes 분리·부모 중복 제거, photo-renderer.js projParams 캐시, interior-session.js getPhotoEnvironment/getPhotoRenderer 분리, interior.js DataTexture 그림자·공유 재질(잎/커튼/액자 톤)·텍스처 생성 축소·progressive Stage1(직접 렌더 첫 프레임)/Stage2(다음 프레임 PMREM·AO·irradiance·fixture)·perf 훅(window.__wolamPerf marks)·각종 가드, main.js startPerf·loadingFrame 1rAF·drawMini 지연/합치기·buildInterior 초기값(initialFurniture/initialFan/initialNight) 전달·syncFan 가드.

검증(실사화 관련만): 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, 로컬 서버 주요 경로 200, 배포본 재생성(modules main-PPLGAFWK/interior-WVUMHFIW/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4, preview.html, wolam-a3.html, wolam-a3.zip 81개 파일·도면 PDF 미포함·CRC 정상). 헤드리스 Chromium(/opt/meta-chromium)은 Hatch WebGL domain policy로 기동이 차단돼 #photo 진입 window.__wolamPerf marks는 미실측이다. 2초 목표 달성 여부는 실기기에서 window.__wolamPerf.marks(photo-first-frame/photo-stage2)로 확인해야 한다. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 수정 패치 4건 적용·배포본 재생성

Gemini 수정 패치 4건을 기계 적용했다: interior.js texture()에서 c.scale(scale,scale)를 const c=cvs.getContext('2d') 뒤로 이동(TDZ 크래시 수정), shadeMap DataTexture에 magFilter/minFilter=THREE.LinearFilter 추가, ensurePhotoStage2 앞에 photoCtx={...ctx,apertures:ctx.apertures||ctx.windows} 스냅샷을 두고 setupPhotoLighting에 ctx 대신 photoCtx 전달, photo-lighting.js 재질 패치 블록 끝에 material.needsUpdate=true 추가.

검증(실사화 관련만): 소스+번들 JS node --check 통과, 반사 심볼 0건, 로컬 서버 주요 경로 200, 배포본 재생성(modules main-LVJPNS4W/interior-JKKUIBRV/site-XOOB6JJL/chunk-XILK5OK2·EXE4TZJ4·TGIRHSQ6, preview.html, wolam-a3.html, wolam-a3.zip 81개 파일·도면 PDF 미포함). GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 패치: Stage1/2 제거·동기 초기화·첫 프레임 대기

실기기에서 실사화 진입 시 어두워졌다 밝아지는 현상(Stage1 직접 렌더 후 Stage2 환경/AO/조명 적용)과 로딩 5~7초 지적에 따라, Gemini 패치를 적용했다: interior.js에서 Stage1/2를 제거하고 photo 시 environment/photoRenderer/photoLighting/fixtures를 첫 프레임 전에 동기 초기화(perfMark photo-env-ready/photo-renderer-ready/photo-lighting-ready), firstFrame Promise(ready 반환, contextLost/dispose 시 settle), initialSun/initialRoom 인자 수용(jump(initialRoom), initialSun으로 solar 초기값 적용), photoStage 참조 완전 제거, getSun 반환 추가. main.js는 buildInterior에 initialSun=tour.getSun()·initialRoom 전달, 중복 setSun/setNight/go/setFurniture 호출 제거(activeRoom(room) 동기화), enter에서 model.ready 대기 후 로딩 종료(document.hidden 가드). photo-lighting.js createFixtureLighting의 scene.updateMatrixWorld(true)를 parts별 updateWorldMatrix(true,true)로 교체. photo-materials.js woodTextures 삼각함수 테이블 호이스팅(각도 덧셈, 픽셀 바이트 동일 검증).

검증(실사화 관련만): 소스+번들 JS node --check 통과, 반사 심볼 0건, photoStage 잔존 0건, 목재 텍스처 픽셀 바이트 차이 0, 로컬 서버 주요 경로 200, 배포본 재생성(modules main-MXAEXJYI/interior-56AIBH2C/site-XOOB6JJL/chunk-XILK5OK2·EXE4TZJ4·TGIRHSQ6; 구 main-LVJPNS4W·interior-JKKUIBRV 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,422,762 bytes, wolam-a3.zip 81개 파일·도면 PDF 미포함·CRC 정상·전수 해시 일치). 로딩 시간 실측은 실기기 window.__wolamPerf.marks 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 프리로드 패치 적용·배포본 재생성

실사화 진입 로딩 최소화(목표 2초, 동작·기능·화질 불변)를 위해 Gemini 프리로드 패치를 적용했다. index.html wolamBoot: URL 정규화(new URL), 기존 modulepreload 링크 스캔으로 중복 방지, error 시 loaded 삭제+link 제거로 재시도 허용, 데이터 절약·느린 연결(2g)에서는 force가 아니면 건너뜀, scenes 마커 원문 유지. main.js: interior 프리로드 스케줄러(requestIdleCallback timeout 2000, 미지원 시 setTimeout 250 폴백, site 로딩 중 경쟁 회피·완료 후 재스케줄, cancel, pagehide 취소/pageshow 재스케줄), loadScene interior 진입 시 force 프리로드, renderPlan 진입 시 프리로드, 진입 버튼(실내 둘러보기 nav·visit·finder) pointerenter/pointerdown/focusin 리스너, 초기 scheduleInteriorPreload 호출.

검증(실사화 관련만): 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, 로컬 서버 주요 경로 200, preview.html scenes manifest에 interior 의존 청크(chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4) 포함 확인, 배포본 재생성(modules main-EUE4C5FI/interior-AOVNENO7/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4; 구 main-MXAEXJYI·interior-56AIBH2C·site-XOOB6JJL·chunk-XILK5OK2·EXE4TZJ4·TGIRHSQ6 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,424,134 bytes, wolam-a3.zip 81개 파일·도면 PDF 미포함·CRC 정상). 로딩 시간 실측은 실기기 window.__wolamPerf.marks 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 로딩 퍼센트 패치 적용·배포본 재생성

세대 입장 시 멈춘 듯한 느낌을 없애기 위해 Gemini 로딩 퍼센트 패치를 적용했다. index.html #loading에 loadingLabel/loadingPercent/loadingProgress(progressbar)를 추가하고 style.css에 진행 바 스타일을 넣었다. interior.js는 buildInteriorGenerator 제너레이터로 분리해 geometry/env/lighting/world/scene 단계에서 yield하며(단계 perfMark 기록), createInterior는 동기 구동으로 기존 동작을 유지하고 createInteriorAsync(onStage/shouldCancel/afterPaint/취소 토큰)는 단계마다 페인트를 양보하며 취소 시 부분 씬을 정리하고 null을 반환한다. ready는 첫 프레임 실제 렌더 시 true, 첫 렌더 예외·contextLost·dispose 시 false로 settle된다. main.js는 INTERIOR_STAGES(photo 0-10-30-50-65-80-100, basic 0-10-40-75-100)로 단조증가 setLoading을 표시하고, afterPaint(2)/waitFirstFrame으로 100%를 첫 프레임 페인트 후에만 표시하며, site 로딩은 퍼센트를 숨긴다. pagehide에서 대기 페인트·프리로드 타이머를 정리하고 pageshow에서 프리로드를 재예약한다. 기존 프리로드(유휴·의도·평면도 진입)는 유지했다.

검증(실사화 관련만): 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, 로컬 서버 주요 경로 200, 배포본 재생성(modules main-OMI4J4EI/interior-74VSTY63/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4; 구 main-EUE4C5FI·interior-AOVNENO7 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,428,354 bytes, wolam-a3.zip 81개 파일 2,099,491 bytes·도면 PDF 미포함·CRC 정상). 퍼센트 표시·로딩 시간 실측은 실기기 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 Gemini 패치: 3D 토글 제거·실사화 고정, 오프라인 다운로드 삭제

KIM 지시(3D 옵션 제거·실사화 기본, 오프라인 다운로드 버튼 삭제)에 따라 Gemini 패치를 적용했다. index.html의 render-choice UI 2곳(세대 입장·실내)과 style.css 관련 선택자를 제거하고, 도움말을 실사화 기준으로 정리했으며(메타 설명·저장 문구 포함), 오프라인 HTML 다운로드 링크·문구를 삭제하고 소스 ZIP 다운로드만 유지했다. main.js는 buildInterior의 photo=true 고정, INTERIOR_STAGES.basic 삭제(로딩 퍼센트는 photo 단계만), sharedLink에서 renderControls.lockPhotoMode() 호출로 바꿨다. render-controls.js는 lockPhotoMode() 추가, setMode가 항상 photo로 강제, 저장된 3d 모드 무시, renderQuality 항상 표시, 패널·설정·측정 등 요소 null 안전 가드를 최소 보강했다.

검증(실사화 관련만): 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, render-choice/오프라인 HTML 저장 잔존 0건(index/preview/wolam-a3.html/style/main), ZIP 다운로드 링크 유지 확인, 로컬 서버 주요 경로 200, 배포본 재생성(modules main-4UTQ2SEI/interior-74VSTY63/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4; 구 main-OMI4J4EI 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,427,234 bytes, wolam-a3.zip 81개 파일 2,095,186 bytes·도면 PDF 미포함·CRC 정상). 실기기 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 이용안내 저장 섹션 삭제

KIM 지시(이용안내 아래쪽 오프라인 파일 저장도 삭제)에 따라 index.html #help의 .sources.downloads(모델하우스 저장) 섹션 전체(소스 코드 ZIP 저장 링크 포함)를 삭제했다.

검증(실사화 관련만): 소스+번들 JS 72개 node --check 통과, 반사 심볼 0건, sources downloads/모델하우스 저장/소스 코드 ZIP 저장 잔존 0건(index/preview/wolam-a3.html 및 zip 내 index.html), 로컬 서버 주요 경로 200, 배포본 재생성(modules main-Z3YVJ4JQ/interior-74VSTY63/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4; 구 main-4UTQ2SEI 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,426,991 bytes, wolam-a3.zip 81개 파일 2,099,341 bytes·도면 PDF 미포함·CRC 정상·전수 해시 일치). 실기기 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 팬트리 구성 옵션 변경 시 시점 유지 수정·배포본 재생성

KIM 지시(팬트리 구성 옵션 변경 시 시점 변경 수정)에 따라 이미 적용된 main.js/interior.js 수정본으로 배포본을 재생성했다. rebuildInterior(null) 경로는 이전 시점(getView)을 보존해 재구축 후 restoreView로 복원하고, interior.js restoreView는 팬트리 방이 구성 변경으로 사라진 경우(pantryRemoved)에도 기존 위치·yaw/pitch·FOV를 유지한다(침실2·3 병합 변경 시에만 예외).

검증(실사화 관련만): 소스 66개+번들 6개 총 72개 node --check 통과, 반사 심볼 잔존 0건, 로컬 서버 주요 경로(/, preview.html, wolam-a3.html, main.js, interior.js, 신규 모듈 6개, wolam-a3.zip) 전부 200, 배포본 재생성(modules main-JWS3WXK6/interior-5MGHGHS2/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4; 구 main-Z3YVJ4JQ·interior-74VSTY63 제거 — 원격에서도 삭제 필요, preview.html, wolam-a3.html 3,426,922 bytes, wolam-a3.zip 81개 파일 2,095,068 bytes·도면 PDF 미포함·CRC 정상·전수 해시 일치). 실기기 확인 필요. GitHub 푸시는 메인 에이전트가 수행한다.

## 2026-12-21 README 3D 모드 문구 정리·배포본 재생성

KIM 지시(README 정리와 원격 zip 최신화 동시 진행)에 따라 수정된 README.md(실사화 고정 기준으로 세대 모델·일조·render-controls 설명 정리, 실내 3D 모드 선택 문구 제거)로 배포본을 재생성했다. 소스 코드 변경이 없어 esbuild 분할 번들(modules main-JWS3WXK6/interior-5MGHGHS2/site-3JSUDMTI/chunk-BGE5Q4L4·UOVWUZUR·Y7YIOWK4)은 기존과 바이트 동일하고, preview.html·wolam-a3.html 3,426,922 bytes도 불변이다. wolam-a3.zip은 기존 81개 파일 구성 그대로 README.md만 최신본으로 교체해 재생성했다(2,095,041 bytes·도면 PDF 미포함·CRC 정상·전수 해시 일치).

검증(실사화 관련만): 소스 66개+번들 6개 총 72개 node --check 통과, 반사 심볼 잔존 0건, 로컬 서버 주요 경로(/, preview.html, wolam-a3.html, main.js, 신규 모듈, wolam-a3.zip) 전부 200. 원격 zip 최신화와 GitHub 푸시는 메인 에이전트가 수행한다.
