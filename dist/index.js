"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const genai_1 = require("@google/genai");
const cors_1 = __importDefault(require("cors"));
const prompts_1 = require("./prompts");
const node_1 = require("./defaultPrompts/node");
const react_1 = require("./defaultPrompts/react");
dotenv_1.default.config();
const ai = new genai_1.GoogleGenAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        "",
});
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.post("/template", async (req, res) => {
    try {
        const { prompt } = req.body;
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt,
                        },
                    ],
                },
            ],
            config: {
                maxOutputTokens: 200,
                systemInstruction: "Return either node or react based on what do you think this project should be built on. Only return a single word either 'node' or 'react'. Do not return anything extra.",
            },
        });
        const answer = response.text;
        if (answer == "react") {
            res.json({
                prompts: [
                    prompts_1.BASE_PROMPT,
                    `Here is an artifact that contains all the files of the project visible to you. \n Consider the contents of All the files in this project ${react_1.basePrompt}\n\n. Here is a list of files that exist on the file system but are not being shown to you:\n\n - .gitignore\n - package-lock.json\n `,
                ],
                uiPrompts: [react_1.basePrompt],
            });
            return;
        }
        if (answer == "node") {
            res.json({
                prompts: [
                    `Here is an artifact that contains all the files of the project visible to you. \n Consider the contents of All the files in this project ${node_1.basePrompt}\n\n. Here is a list of files that exist on the file system but are not being shown to you:\n\n - .gitignore\n - package-lock.json\n `,
                ],
                uiPrompts: [node_1.basePrompt],
            });
            return;
        }
        if (answer != "react" && answer != "node") {
            res.status(403).json({
                message: "You cant access this endpoint",
            });
            return;
        }
    }
    catch (error) {
        console.error("Error in /template:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});
app.post("/chat", async (req, res) => {
    try {
        const messages = req.body.messages;
        // Transform messages to Gemini format
        const geminiMessages = messages.map((msg) => ({
            role: msg.role === "assistant" ? "model" : "user",
            parts: [{ text: msg.content }],
        }));
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: geminiMessages,
            config: {
                systemInstruction: (0, prompts_1.getSystemPrompt)(),
                maxOutputTokens: 8000,
            },
        });
        console.log(response.text);
        res.json({
            response: response.text,
        });
    }
    catch (error) {
        console.error("Error in /chat:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
exports.default = app;
//# sourceMappingURL=index.js.map