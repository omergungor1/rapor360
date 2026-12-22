const config = {
  devIndicators: false,
  serverExternalPackages: ["ffmpeg-static", "onnxruntime-node"],
  outputFileTracingIncludes: {
    "/api/analyze": ["./node_modules/ffmpeg-static/ffmpeg*"],
    "/api/playback": [
      "./node_modules/ffmpeg-static/ffmpeg*",
      "./.models/turkish.onnx",
    ],
  },
};
export default config;
