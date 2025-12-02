import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertBillSchema, insertBillItemSchema } from "@shared/schema";

async function extractItemsFromImage(base64Image: string): Promise<any[]> {
  try {
    const apiKey = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;
    const baseUrl = process.env.AI_INTEGRATIONS_GEMINI_BASE_URL;
    
    if (!apiKey || !baseUrl) {
      throw new Error("Gemini API credentials not configured");
    }

    const prompt = `You are an expert at reading restaurant receipts and bills. 
  
Analyze this receipt image and extract all items with their quantities and prices.

Return a JSON array with this exact structure:
[
  {
    "name": "item name",
    "quantity": number,
    "price": number (price per unit in decimal format)
  }
]

Only return the JSON array, no other text. If you cannot read the receipt clearly, still extract what you can see.`;

    // Call Gemini API directly via REST
    const response = await fetch(`${baseUrl}/v1beta/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image,
              }
            },
            {
              text: prompt
            }
          ]
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Gemini API error:", error);
      throw new Error(`Gemini API error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    if (!text) {
      throw new Error("No response from Gemini");
    }

    try {
      // Extract JSON from response (might be wrapped in markdown code blocks)
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("No JSON array found in response");
      
      const items = JSON.parse(jsonMatch[0]);
      return items;
    } catch (error) {
      console.error("Failed to parse Gemini response:", text, error);
      return [];
    }
  } catch (error) {
    console.error("Extract items error:", error);
    throw error;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/scan", async (req, res) => {
    try {
      const { image } = req.body;
      
      if (!image) {
        return res.status(400).json({ error: "No image provided" });
      }

      // Extract base64 from data URL if needed
      let base64Image = image;
      if (image.startsWith("data:image")) {
        base64Image = image.split(",")[1];
      }

      // Extract items from image using Gemini
      const extractedItems = await extractItemsFromImage(base64Image);

      if (!extractedItems || extractedItems.length === 0) {
        return res.status(400).json({ error: "Could not extract items from receipt" });
      }

      // Calculate total
      const total = extractedItems.reduce((sum: number, item: any) => {
        return sum + (item.price * item.quantity);
      }, 0);

      // Create bill
      const billData = insertBillSchema.parse({
        restaurantName: "Scanned Receipt",
        total: total.toString(),
      });

      const bill = await storage.createBill(billData);

      // Add items to bill
      const billItemsData = extractedItems.map((item: any) =>
        insertBillItemSchema.parse({
          billId: bill.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price.toString(),
        })
      );

      await storage.addBillItems(billItemsData);

      // Format response to match frontend expectations
      const formattedItems = extractedItems.map((item: any, index: number) => ({
        id: index.toString(),
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        assignedTo: [],
      }));

      return res.json({
        success: true,
        items: formattedItems,
        total: total,
        billId: bill.id,
      });
    } catch (error) {
      console.error("Scan error:", error);
      return res.status(500).json({
        error: "Failed to process receipt",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  return httpServer;
}
