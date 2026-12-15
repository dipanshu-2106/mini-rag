# Gold set
Document: `eval/test_document.txt` (save it in the app with the title `test_document.txt`).
Run on the live app: https://mini-rag-ashy.vercel.app (Dec 15, 2026).
The index also held `orbit_cycles_handbook.md`, which acts as an unrelated distractor document.
| # | Question | Expected answer | Actual answer | Pass? |
|---|----------|-----------------|---------------|-------|
| 1 | What are the library timings? | Monday to Saturday, 9:00 AM to 8:00 PM | Open Monday through Saturday from 9:00 AM to 8:00 PM [1] | Yes |
| 2 | How much is membership for students? | 300 rupees per year | Student membership costs 300 rupees per year [1] | Yes |
| 3 | How many books can I borrow, and for how long? | 4 books for 14 days | Up to 4 books at a time, each loan lasts 14 days, one renewal of 7 days possible [1] | Yes |
| 4 | I returned 2 books 3 days late. What is the fee? | 30 rupees | 5 rupees per book per day, so 2 x 3 x 5 = 30 rupees [1] | Yes |
| 5 | Does the library have parking? | Not found in the documents | I could not find the answer in the uploaded documents. | Yes |
Success rate: 5 / 5
## Retrieval note (precision and recall)
- Answer accuracy: 5 of 5 (4 answerable questions answered correctly, 1 unanswerable question correctly declined).
- Recall: for the 4 answerable questions, the one relevant chunk was retrieved and ranked first every time (4 of 4).
- Precision of the 3 sources shown: about 1 of 3 (0.33). Only the `test_document.txt` chunk was relevant. The other two sources came from `orbit_cycles_handbook.md`. The index is tiny, so weak chunks still pass the rerank minimum score of 0.15. A higher `RERANK_MIN_SCORE` would likely raise precision, but it has not been tested.
- For the unanswerable question the model declined correctly, although unrelated sources were still listed.
- Latency was about 0.8 to 1.3 s per question, with an estimated cost of about $0.0023 per question (assumed list prices).
Limits: the document is a single chunk, so this checks grounding more than retrieval. Add a longer document and more questions to test retrieval properly.