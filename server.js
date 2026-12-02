

import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(".", { dotfiles: "deny" }));

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("Gemini API Key পাওয়া যায়নি। .env ফাইল পরীক্ষা করো।");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

app.post("/api/chat", async (req, res) => {
    try {
        const message = req.body.message;

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                reply: "দয়া করে একটি মেসেজ লেখো।"
            });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: message
        });

        res.json({
            reply: response.text || "কোনো উত্তর পাওয়া যায়নি।"
        });

    } catch (error) {
        console.error("Gemini Error:", error.message);

        res.status(500).json({
            reply: "দুঃখিত! Gemini AI-এর সঙ্গে যোগাযোগ করতে সমস্যা হয়েছে।"
        });
    }
});

app.listen(PORT, () => {
    console.log(`MHS AI Chat চালু হয়েছে: http://localhost:${PORT}`);
});
