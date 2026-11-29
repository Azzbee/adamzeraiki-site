// Scroll film for the home page: a 15 s Higgsfield (Seedance 2.5) fly-through of the room,
// generated from the six room stills in public/ai/scenes, cut into 144 frames and packed into
// sprite sheets. The sheets are hosted on Higgsfield's CDN (CORS open), one set per orientation.
const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3MmP024fNPKblAxZcys4h7VWuVk/';
const u = (ids: string[]) => ids.map((id) => `${CDN}${id}.webp`);

export type FilmVariant = {
  sheets: string[]; cols: number; rows: number; fw: number; fh: number; frames: number;
  cuts: number[]; // frame indices where the shot changes; drawn as a short dissolve
  caps: [number, number][]; // scroll windows (0..1) for each caption, in page order
};

export const film: { wide: FilmVariant; tall: FilmVariant } = {
  wide: {
    sheets: u([
      '86899356-009b-4db3-b4e0-d8eca9c120f8', '092c50f6-166e-44d6-8c02-9eda50eb9709', '0e20f349-e041-42e5-8ddb-257ef77f7864',
      'a899bc61-86c4-449c-8cf9-5f95ca160f70', '28348115-a2f2-4c32-a638-da5732e8e63c', 'bd9c03d4-6ffd-491f-bdd5-bd0b963bcc18',
      'dc33a4b0-f4e5-4266-9039-82f5383aca6b', 'c4727faf-703b-475c-b676-a121cb1a39d0', 'e228e50b-3ea0-482b-85db-4ae0a6c3bc33',
    ]),
    cols: 4, rows: 4, fw: 1280, fh: 720, frames: 144,
    cuts: [22, 54, 96, 118],
    caps: [[0.16, 0.33], [0.36, 0.45], [0.47, 0.64], [0.68, 0.81], [0.85, 1.01]],
  },
  tall: {
    sheets: u([
      '6c49fa0a-4164-4178-ac41-a5f97b845450', 'f5de7c26-6229-4278-a9e3-158ea1790507', '674c238e-eaa2-4d43-8231-f961feab5189',
      'b078b41f-8e83-4896-9d63-dff20446930a', 'c608e45f-1522-49cf-8da8-66af3b769081', '8e2bccad-c5a8-44d6-a359-7bdfeb6de509',
      '17ec8ba1-1d02-4e07-8868-642572dd667e', 'da163cdf-3a1f-46b0-82d3-14dd306257e7', '8ef5c40c-696c-42f0-9956-3370e7a66e78',
      '64072196-75b2-4de7-8610-7bc6890d1db7', '2270da6b-b5eb-4a3e-aa95-8a8902c6de97', '6724eecf-ca21-42dc-bfdb-cbb64407a699',
    ]),
    cols: 4, rows: 3, fw: 720, fh: 1280, frames: 144,
    cuts: [],
    caps: [[0.0, 0.14], [0.16, 0.26], [0.28, 0.46], [0.58, 0.74], [0.8, 1.01]],
  },
};
