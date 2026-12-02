
import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(".", { dotfiles: "deny" }));

const apiKey = process.env.GEMINI_API_KEY;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const PAGE_ID = process.env.PAGE_ID;

if (!apiKey) {
    console.error("GEMINI_API_KEY পাওয়া যায়নি!");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

// Website AI Chat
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
            reply: "দুঃখিত! AI-এর সঙ্গে যোগাযোগ করতে সমস্যা হয়েছে।"
        });
    }
});

// Facebook Webhook Verification
app.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN && VERIFY_TOKEN) {
        return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
});

// Send reply to Facebook Messenger
async function sendMessengerReply(senderId, message) {
    const url = `https://graph.facebook.com/v25.0/${PAGE_ID}/messages`;

    const response = await fetch(
        `${url}?access_token=${encodeURIComponent(PAGE_ACCESS_TOKEN)}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                recipient: { id: senderId },
                messaging_type: "RESPONSE",
                message: { text: message }
            })
        }
    );

    const result = await response.json();

    if (!response.ok) {
        console.error("Messenger Error:", result);
    }
}

// Receive Facebook Messenger messages
app.post("/webhook", (req, res) => {
    res.sendStatus(200);

    if (req.body.object !== "page") return;

    for (const entry of req.body.entry || []) {
        for (const event of entry.messaging || []) {
            if (!event.message || event.message.is_echo) continue;

            const senderId = event.sender?.id;
            const userMessage = event.message.text;

            if (!senderId || !userMessage) continue;

            (async () => {
                try {
                    const response = await ai.models.generateContent({
                        model: "gemini-3.5-flash-lite",
                        contents: userMessage
                    });

                    const reply = response.text ||
                        "দুঃখিত! আবার চেষ্টা করুন।";

                    await sendMessengerReply(senderId, reply);

                } catch (error) {
                    console.error("Messenger AI Error:", error.message);
                }
            })();
        }
    }
});

app.listen(PORT, () => {
    console.log(`MHS AI Chat চালু হয়েছে: ${PORT}`);
});

