/* 新思想政考通 · 应用配置（仅含公钥，可随 APK 分发） */
window.APP_CFG = {
  cfgV: 1,
  builtAt: '2026-12-21T01:33:28.139Z',
  keyFp: '27ABD1616701F7F2',
  sellerPubJwk: {"kty":"EC","x":"qV3SEsf0ZvElUIBn1UbyZOps5V8YIFT0HX8_7OsAAKk","y":"CvApElsgTk2y6x2aR9hWnF9bcUMNTDpMu5hSvHWaQwI","crv":"P-256"},
  /* 题库热更新源（按顺序重试）；打包前可改，也可在题库编辑页导出时写入 bank meta.update.urls */
  updateUrls: [],
  /* 离线优先：仅检查更新时联网；每日最多自动检查一次 */
  autoCheckDaily: true
};
