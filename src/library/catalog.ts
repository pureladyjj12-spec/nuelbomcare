export type Area = "mind" | "day" | "memory";
export const areaNames = {
  mind: "마음 쉼터",
  day: "건강한 하루",
  memory: "추억 여행",
};
export type Content = {
  id: string;
  area: Area;
  category: string;
  title: string;
  paragraphs: string[];
  image?: string;
  questions?: string[];
  audio?: string;
  activity?: "breath" | "thanks";
  video?: {
    poster: string;
    source: string;
    src?: string;
    seconds?: number;
    captions?: string;
  };
};
const image = (i: number) => "/library/scene-" + i + ".webp";
export const safeMove =
  "자신의 건강 상태와 편안한 움직임 범위에 맞춰 주세요. 통증이나 어지럼이 생기면 멈추고 쉬세요. 운동이 적합한지 확신하기 어렵다면 의료진에게 먼저 문의하세요.";
export const helpUrl = "https://www.mentalhealth.go.kr/portal/main/index.do";
export const catalog: Content[] = [
  {
    id: "stream",
    area: "mind",
    category: "마음 안정 명상",
    title: "숲길에서 잠시 쉬어가기",
    paragraphs: [
      "물가의 빛과 나뭇잎을 바라보며 잠시 쉬는 무음 영상입니다. 한국어 자막으로 감상 안내를 읽을 수 있어요.",
    ],
    image: image(5),
    video: {
      poster: image(5),
      src: "/library/stream.webm",
      seconds: 24,
      source: "늘봄케어 자체 제작",
      captions: "/library/stream.vtt",
    },
  },
  {
    id: "breath",
    area: "mind",
    category: "마음 안정 명상",
    title: "천천히 숨 쉬기",
    paragraphs: [
      "발을 편안히 내려놓고 어깨의 힘을 풀어요. 안내보다 내 호흡을 우선하고, 불편하면 언제든 멈추세요.",
    ],
    activity: "breath",
  },
  {
    id: "depression",
    area: "mind",
    category: "노인 우울증 이해하기",
    title: "즐거움이 줄었을 때",
    paragraphs: [
      "노년에도 우울증을 경험할 수 있습니다. 좋아하던 일에 흥미가 줄거나, 잠과 식사가 달라져 생활이 버거울 수 있어요.",
      "이런 변화가 이어지면 언제부터 무엇이 힘들었는지 편한 말로 적어 의료진과 이야기해 보세요. 가족은 서둘러 조언하기보다 어떤 하루였는지 먼저 물어볼 수 있어요.",
    ],
  },
  {
    id: "company",
    area: "mind",
    category: "외로움과 스트레스 관리",
    title: "안부 한마디 건네기",
    paragraphs: [
      "대화하고 싶은 한 사람을 떠올려 보세요. 길게 말하지 않아도 괜찮아요.",
      "“오늘 문득 생각이 났어요. 요즘 어떻게 지내세요?”처럼 짧은 말로 시작해 보세요. 연락하기 힘든 날에는 듣고 싶은 말을 자신에게 건네 보세요.",
    ],
  },
  {
    id: "melody",
    area: "mind",
    category: "편안한 음악",
    title: "느린 오후의 다섯 음",
    paragraphs: [
      "볼륨을 작게 맞추고 맑은 종소리처럼 이어지는 짧은 선율을 들어보세요. 늘봄케어가 만든 연주입니다.",
    ],
    audio: "/library/melody.wav",
  },
  {
    id: "rain",
    area: "mind",
    category: "자연의 소리",
    title: "창가의 잔잔한 빗소리",
    paragraphs: [
      "가느다란 빗줄기를 떠올리며 소리의 세기가 천천히 달라지는 순간을 들어보세요. 빗소리를 본떠 만든 합성 음원입니다.",
    ],
    audio: "/library/rain.wav",
  },
  {
    id: "gratitude",
    area: "mind",
    category: "긍정적인 일상 활동",
    title: "오늘 감사했던 한 장면",
    paragraphs: [
      "고마웠던 사람이나 작은 일을 떠올려요. 쓰고 싶을 때만 한마디를 적어도 좋아요.",
    ],
    activity: "thanks",
  },
  {
    id: "chair",
    area: "day",
    category: "의자 체조",
    title: "의자에서 발뒤꿈치 들기",
    paragraphs: [
      "바퀴가 없고 미끄러지지 않는 튼튼한 의자에 앉아 양발을 바닥에 둡니다.",
      "발끝은 바닥에 두고 양쪽 발뒤꿈치를 살짝 들었다 내려놓으세요. 편안한 만큼만 반복하고 쉬어 주세요.",
    ],
  },
  {
    id: "chair-film",
    area: "day",
    category: "의자 체조",
    title: "의자에 앉아 따라 하는 동작",
    paragraphs: [
      "영상 등록 전에는 같은 분류의 ‘의자에서 발뒤꿈치 들기’ 글 안내를 이용하세요.",
    ],
    video: { poster: "/garden.webp", source: "제작 기관 미정" },
  },
  {
    id: "hands",
    area: "day",
    category: "손가락 체조",
    title: "엄지와 손끝 인사하기",
    paragraphs: [
      "손에 힘을 풀고 무릎 위에 올려 보세요.",
      "엄지와 검지 끝을 가볍게 맞댔다 떼고, 다음 손가락으로 옮겨 보세요. 닿기 어려운 손가락은 건너뛰어도 좋습니다.",
    ],
  },
  {
    id: "stretch",
    area: "day",
    category: "가벼운 스트레칭",
    title: "어깨를 천천히 풀어 보기",
    paragraphs: [
      "편안히 앉아 양팔을 몸 옆에 둡니다.",
      "숨을 편하게 쉬며 어깨를 조금 올렸다 내려놓으세요. 움직임을 작게 시작하고 편안한 지점에서 쉬세요.",
    ],
  },
  {
    id: "walk",
    area: "day",
    category: "걷기 습관",
    title: "쉬어 갈 곳이 있는 산책길",
    paragraphs: [
      "평탄하고 익숙한 길에서 돌아올 지점과 앉아서 쉴 곳을 먼저 정해요.",
      "편한 신발을 신고 평소 쓰는 보행 보조기구를 챙기세요. 몸 상태에 따라 짧게 걷거나 다음 날로 미뤄도 괜찮습니다.",
    ],
  },
  {
    id: "sleep",
    area: "day",
    category: "수면 관리",
    title: "잠들기 전 방을 둘러보기",
    paragraphs: [
      "침대까지 가는 길에 발에 걸릴 물건을 치우고, 밤에 켤 조명을 손이 닿는 곳에 두세요.",
      "오늘 편안했던 일을 한 가지 떠올리고 몸을 쉬게 해 주세요. 잠 문제로 낮 생활이 힘들면 의료진에게 이야기하세요.",
    ],
  },
  {
    id: "routine",
    area: "day",
    category: "일상 건강관리",
    title: "내일 아침 준비하기",
    paragraphs: [
      "달력에서 내일 일정을 확인하고 필요한 물건을 한곳에 놓아 보세요.",
      "외출이 있다면 출발 시간과 함께 갈 사람을 확인하세요. 마친 뒤 오늘의 건강 미션에도 들러 보세요.",
    ],
  },
  ...(
    [
      [
        "alley",
        "그 시절 우리 동네",
        "골목 끝에서 놀던 오후",
        "자전거가 서 있는 골목에 아이들이 모였습니다. 땅에 선을 긋고 시작하던 놀이를 떠올려 보세요.",
        "학창 시절에 어떤 놀이를 즐겼나요?",
        "해 질 무렵 나를 부르던 목소리는 누구의 것이었나요?",
      ],
      [
        "noodles",
        "추억의 음식",
        "따뜻한 국수 한 그릇",
        "양은상 위 국수에 고명이 올라가 있습니다. 그릇을 건네던 손과 부엌의 냄새를 떠올려 보세요.",
        "어릴 적 가장 좋아했던 음식은 무엇인가요?",
        "그 음식을 누구와 나누고 싶나요?",
      ],
      [
        "kitchen",
        "옛날 생활용품",
        "부엌 선반의 돌절구",
        "공이로 깨나 곡식을 찧던 돌절구가 놓여 있습니다. 집집마다 익숙했던 부엌 소리가 있었지요.",
        "우리 집 부엌에서 자주 쓰던 물건은 무엇인가요?",
        "그 물건을 사용할 때 어떤 소리가 났나요?",
      ],
      [
        "holiday",
        "명절과 전통문화",
        "함께 빚던 송편",
        "손으로 빚은 송편을 솔잎 위에 놓습니다. 같은 반죽이어도 빚는 사람마다 모양이 달랐지요.",
        "기억에 남는 명절 음식이 있나요?",
        "함께 준비하던 사람과 어떤 이야기를 나눴나요?",
      ],
      [
        "radio",
        "추억의 노래 소개",
        "라디오 곁의 아리랑",
        "아리랑은 여러 지역에서 각자의 가락으로 불러 온 민요입니다. 창가의 라디오를 보며 익숙했던 노래를 떠올려 보세요.",
        "라디오에서 흘러나오면 따라 부르던 노래는 무엇인가요?",
        "그 노래를 들으면 어떤 장소가 생각나나요?",
      ],
    ] as const
  ).map(([id, category, title, description, a, b], i) => ({
    id,
    area: "memory" as const,
    category,
    title,
    paragraphs: [description],
    image: image(i),
    questions: [a, b],
  })),
];
