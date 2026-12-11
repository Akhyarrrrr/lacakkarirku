import { isDemoUser } from "@/lib/demo";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth-session";
import { parseCVWithAI } from "@/lib/cv-parser";
import { scoreJobsForUser } from "@/lib/fit/run";
import { extractPdfText } from "@/lib/pdf";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  }
  if (await isDemoUser(userId)) {
    return NextResponse.json({ error: "CV upload is off in the demo" }, { status: 403 });
  }

  console.log(`[CV Upload] Starting for user: ${userId}`);

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const name = String(formData.get("name") || "").trim();
    const targetRole = String(formData.get("targetRole") || "").trim();
    const makeDefault = formData.get("makeDefault") === "true";

    if (!file) {
      console.error("[CV Upload] No file found in form data");
      return NextResponse.json({ error: "No file in the upload." }, { status: 400 });
    }
    if (!name || name.length > 80 || targetRole.length > 120) {
      return NextResponse.json({ error: "Give the CV a name (up to 80 characters)." }, { status: 400 });
    }

    console.log(`[CV Upload] File received: ${file.name}, Size: ${file.size}, Type: ${file.type}`);

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "The file is over 5 MB." }, { status: 400 });
    }

    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      return NextResponse.json({ error: "Only PDF files work." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log("[CV Upload] Buffer created, starting PDF parse...");

    let text = "";
    try {
      text = await extractPdfText(buffer);
      console.log(`[CV Upload] PDF parsed successfully, text length: ${text.length}`);
    } catch (pdfError: unknown) {
      console.error("[CV Upload] PDF Parse Internal Error:", pdfError);

      return NextResponse.json({ 
        error: "Could not read the PDF. Check that it is not password-protected or damaged.",
        details: getErrorMessage(pdfError)
      }, { status: 500 });
    }

    if (!text || text.trim().length === 0) {
      console.error("[CV Upload] Extracted text is empty");
      return NextResponse.json({ error: "This PDF has no text in it. A scanned image will not work; export the PDF from your editor." }, { status: 400 });
    }

    // Clean text: remove extra whitespace and non-printable characters
    text = text.replace(/\s+/g, ' ').trim();

    console.log("[CV Upload] Sending text to AI for analysis...");
    let parsedData;
    try {
      parsedData = await parseCVWithAI(text, userId, name, targetRole, makeDefault);
      console.log("[CV Upload] AI Analysis complete");
    } catch (aiError: unknown) {
      console.error("[CV Upload] AI Analysis Error:", aiError);
      return NextResponse.json({ 
        error: "The AI could not read the CV. Try again in a moment.",
        details: getErrorMessage(aiError)
      }, { status: 500 });
    }
    
    // Batch matching
    try {
      console.log("[CV Upload] Starting batch match...");
      await scoreJobsForUser(userId, new Date(0));
      console.log("[CV Upload] Batch match complete");
    } catch (matchError) {
      console.warn("[CV Upload] Match calculation failed:", matchError);
    }

    return NextResponse.json({ success: true, data: parsedData });
  } catch (error: unknown) {
    console.error("[CV Upload] Global Error:", error);
    return NextResponse.json({ 
      error: "Something went wrong while processing the CV.",
      details: getErrorMessage(error)
    }, { status: 500 });
  }
}
