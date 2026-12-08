/*
 * 자동차 정비소 작업 패널 데이터.
 * 주문 키오스크가 아니라 screen: 'garage' 전용 화면을 연다.
 *
 * 차가 들어올 때마다 고장 부위가 랜덤으로 1~3곳 정해진다.
 * 작업 항목 id 는 화면의 자동차 그림 부품과 짝을 이룬다 (js/screens/garage.js 의 PARTS):
 *   door=문, wheel=바퀴, glass=유리창, bumper=범퍼, light=라이트, engine=엔진
 */
registerStore({
  id: 'garage',
  name: '자동차 정비소',
  brand: 'AUTO CARE',
  icon: 'wrench',
  cover: 'img/garage/cover.webp',
  themeColor: '#1E5AA8',
  screen: 'garage',

  /* 리프트(작업대) 수 */
  bayCount: 4,

  /* 한 대당 고장 부위 수 (최소~최대) */
  damageMin: 1,
  damageMax: 3,

  /* 작업 항목 (화면의 체크 버튼) */
  tasks: [
    { id: 'door',   name: '문 교체',     icon: 'door' },
    { id: 'wheel',  name: '바퀴 교체',   icon: 'tire' },
    { id: 'glass',  name: '유리 교체',   icon: 'glass' },
    { id: 'bumper', name: '범퍼 수리',   icon: 'bumper' },
    { id: 'light',  name: '라이트 교체', icon: 'light' },
    { id: 'engine', name: '엔진 수리',   icon: 'engine' }
  ],

  /* 들어오는 차들. 출고하면 다음 차가 들어온다 (color = 차체 색) */
  cars: [
    { plate: '12가 3456', model: '흰색 SUV',    color: '#E9ECEF', km: 48210 },
    { plate: '34나 7890', model: '파란 세단',   color: '#3B6FB6', km: 12503 },
    { plate: '56다 1234', model: '빨간 해치백', color: '#C8102E', km: 90330 },
    { plate: '78라 5678', model: '검정 세단',   color: '#3A3D42', km: 150420 },
    { plate: '90마 2468', model: '노란 경차',   color: '#F2C230', km: 6120 },
    { plate: '11바 1357', model: '초록 왜건',   color: '#2E8B57', km: 73300 }
  ]
});
