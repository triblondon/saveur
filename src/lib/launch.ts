/** Install artwork and Apple startup image dimensions shared with the asset generator. */

export const background = "#fff9ee";

// Apple matches startup images by portrait screen size in points, pixel ratio and orientation.
const screens = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3],
  [414, 896, 2], [414, 896, 3], [360, 780, 3], [390, 844, 3],
  [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3],
  [420, 912, 3], [440, 956, 3],
  [768, 1024, 2], [744, 1133, 2], [810, 1080, 2], [820, 1180, 2],
  [834, 1112, 2], [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2]
];

export const startupImages = screens.flatMap(([w, h, scale]) =>
  ["portrait", "landscape"].map(orientation => {
    const width = (orientation === "portrait" ? w : h) * scale;
    const height = (orientation === "portrait" ? h : w) * scale;
    return {
      width, height, scale,
      url: `/launch/${width}x${height}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${scale}) and (orientation: ${orientation})`
    };
  })
);
