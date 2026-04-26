import dotenv from "dotenv";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import cors from "cors";
import { BASE_PROMPT, getSystemPrompt } from "./prompts";
import { basePrompt as nodeBasePrompt } from "./defaultPrompts/node";
import { basePrompt as reactBasePrompt } from "./defaultPrompts/react";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey:
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    "",
});

const app = express();
app.use(cors());
app.use(express.json());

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
        systemInstruction:
          "Return either node or react based on what do you think this project should be built on. Only return a single word either 'node' or 'react'. Do not return anything extra.",
      },
    });

    const answer = response.text;

    if (answer == "react") {
      res.json({
        prompts: [
          BASE_PROMPT,
          `Here is an artifact that contains all the files of the project visible to you. \n Consider the contents of All the files in this project ${reactBasePrompt}\n\n. Here is a list of files that exist on the file system but are not being shown to you:\n\n - .gitignore\n - package-lock.json\n `,
        ],
        uiPrompts: [reactBasePrompt],
      });
      return;
    }

    if (answer == "node") {
      res.json({
        prompts: [
          `Here is an artifact that contains all the files of the project visible to you. \n Consider the contents of All the files in this project ${nodeBasePrompt}\n\n. Here is a list of files that exist on the file system but are not being shown to you:\n\n - .gitignore\n - package-lock.json\n `,
        ],
        uiPrompts: [nodeBasePrompt],
      });
      return;
    }

    if (answer != "react" && answer != "node") {
      res.status(403).json({
        message: "You cant access this endpoint",
      });
      return;
    }
  } catch (error) {
    console.error("Error in /template:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

app.post("/chat", async (req, res) => {
  try {
    const messages = req.body.messages;

    // Transform messages to Gemini format
    const geminiMessages = messages.map((msg: any) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: geminiMessages,
      config: {
        systemInstruction: getSystemPrompt(),
        maxOutputTokens: 8000,
      },
    });

    console.log(response.text);
    res.json({
      response: response.text,
    });
  } catch (error) {
    console.error("Error in /chat:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

export default app;
