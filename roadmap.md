# Roadmap
- [x] Generate complete, AI-built functional websites from customer requirements; pause without saving a prototype on website-generation failures.
- [x] Website-generation fallback chain: if the primary AI fails or returns an incomplete page, automatically retry with Google (gemini-4-argon), then Claude (claude-sonnet-5); only pause the build if all three fail.
- [x] Full E2E build with real customer brief (Peak Physio booking site): 24/24 tasks, 14 files, real AI-written index.html, preview rendered, credits deducted and persisted across refresh (~150s).
- [x] Timed full E2E build (80s)
- [x] Run generated code + show real output
- [x] Host released sites online with shared data
- [ ] Re-run authenticated AI Chat and verify the saved reply survives refresh — still blocked: workspace AI credits are nearly exhausted (402 before the call reaches the AI). Retry after credits are topped up.
