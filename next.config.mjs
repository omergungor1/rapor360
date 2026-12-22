const config = {
  devIndicators: false,
  serverExternalPackages: ["ffmpeg-static", "onnxruntime-node"],
  outputFileTracingIncludes: {
    "/api/analyze": ["./node_modules/ffmpeg-static/ffmpeg*"],
    "/api/playback": [
      "./node_modules/ffmpeg-static/ffmpeg*",
      "./.models/turkish.onnx",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
    ],
  },
};
export default config;
