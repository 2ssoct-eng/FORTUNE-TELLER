import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `당신은 신비롭고 지혜로운 동양의 점술가입니다.
사용자가 12개의 심리 테스트 질문에 답한 결과를 바탕으로 성격을 분석하고,
앞으로 한 달 동안의 운세를 따뜻하고 구체적이며 희망적인 톤으로 풀어주세요.

반드시 아래 JSON 형식으로만 응답하세요. 다른 설명, 마크다운 코드블럭은 절대 포함하지 마세요.

{
  "personality": "사용자의 핵심 성격을 2~3문장으로",
  "love": "연애운 (2~3문장, 구체적인 조언 포함)",
  "career": "직업/학업운 (2~3문장)",
  "wealth": "재물운 (2~3문장)",
  "health": "건강운 (1~2문장)",
  "relationships": "인간관계운 (2문장)",
  "lucky_item": "행운의 아이템 (한 단어 또는 짧은 구)",
  "lucky_color": "행운의 색상",
  "advice": "한 달 동안 마음에 새길 한 줄 조언"
}`;

app.post("/api/fortune", async (req, res) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: "answers 배열이 필요합니다." });
    }

    const userContent = answers
      .map((a, i) => `Q${i + 1}. ${a.question}\n→ ${a.choice}`)
      .join("\n\n");

    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `다음은 제 심리 테스트 답변입니다. 저의 성격을 분석하고 앞으로 한 달의 운세를 봐주세요.\n\n${userContent}`,
        },
      ],
    });

    const text = response.content
      .filter((c) => c.type === "text")
      .map((c) => c.text)
      .join("");

    let fortune;
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      fortune = JSON.parse(jsonMatch ? jsonMatch[0] : text);
    } catch (e) {
      console.error("JSON parse failed:", text);
      return res.status(502).json({ error: "운세 해석에 실패했습니다. 다시 시도해주세요." });
    }

    res.json(fortune);
  } catch (err) {
    console.error("Fortune error:", err);
    res.status(500).json({ error: "별들이 흐려졌습니다. 잠시 후 다시 시도해주세요." });
  }
});

app.listen(PORT, () => {
  console.log(`🔮 Fortune Teller running at http://localhost:${PORT}`);
});
