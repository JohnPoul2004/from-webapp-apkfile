import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";

// Initialize the Gemini client (automatically reads process.env.GEMINI_API_KEY)
const ai = new GoogleGenAI();

/**
 * Helper to convert a local file to InlineData object for Gemini
 */
export function fileToGenerativePart(filePath: string, mimeType: string) {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType,
    },
  };
}

/**
 * Helper to convert Base64 string directly to InlineData object
 */
export function base64ToGenerativePart(base64Data: string, mimeType = "image/png") {
  const cleanData = base64Data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  return {
    inlineData: {
      data: cleanData,
      mimeType,
    },
  };
}

export async function generateImageFromInput(
  inputImagePath?: string,
  promptText = "Transform this image into a futuristic cyberpunk watercolor painting. Keep the main composition."
) {
  try {
    const resolvedPath = inputImagePath || path.join(__dirname, "input_photo.png");
    const mimeType = "image/png";

    // 1. Prepare contents array with prompt instruction
    const textPrompt = {
      text: promptText,
    };
    const contents: any[] = [textPrompt];

    // Prepare input image if file exists
    if (fs.existsSync(resolvedPath)) {
      const imagePart = fileToGenerativePart(resolvedPath, mimeType);
      contents.push(imagePart);
    }

    console.log("Sending request to Nano Banana (gemini-3.1-flash-image)...");

    // 2. Call generateContent with input image and prompt
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-image", // Nano Banana 2
      contents: contents,
    });

    // 3. Extract generated image parts from response
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No response generated.");
    }

    const parts = candidates[0].content?.parts;
    if (!parts) {
      throw new Error("No parts in response content.");
    }

    let savedCount = 0;
    const outputFiles: string[] = [];
    const outputBase64List: string[] = [];

    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        const imageBuffer = Buffer.from(part.inlineData.data, "base64");
        const outputPath = path.join(__dirname, `output_image_${++savedCount}.png`);

        fs.writeFileSync(outputPath, imageBuffer);
        console.log(`Saved output image to: ${outputPath}`);
        outputFiles.push(outputPath);
        outputBase64List.push(part.inlineData.data);
      }
    }

    if (savedCount === 0) {
      console.log("Response did not contain inline image data.");
    }

    return {
      outputFiles,
      outputBase64List,
      savedCount,
    };
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
}
