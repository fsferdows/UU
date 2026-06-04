import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "mock_database.json");

// Helper to read database safely
function readDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading database", err);
  }
  // Fallback defaults
  return { students: [], attendance_logs: [], stats: { current_occupancy: 0, total_entries_today: 0, total_exits_today: 0 } };
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing database", err);
  }
}

// Initialize Gemini client lazily
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  
  // Standard Middlewares
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // API Endpoint: Get stats, logs, students
  app.get("/api/dashboard", (req: Request, res: Response) => {
    const db = readDB();
    res.json({
      students: db.students,
      logs: db.attendance_logs,
      stats: db.stats,
    });
  });

  // API Endpoint: Scan ID card through Gemini Vision OCR or Fallback
  app.post("/api/scan-id", async (req: Request, res: Response) => {
    try {
      const { image, mimeType, filename } = req.body;
      if (!image) {
        return res.status(400).json({ error: "No image content provided." });
      }

      let studentId = "";
      let fullName = "";
      let confidence = 0.95;

      const ai = getGeminiClient();
      if (ai) {
        try {
          console.log("Analyzing ID Card with Gemini Vision...");
          // Clean base64 by stripping space, carriage returns and line feeds
          const cleanBase64 = (image.includes(";base64,") ? image.split(";base64,")[1] : image).replace(/\s/g, "");
          
          // Map unrecognized SVG MIME type to standard JPEG/PNG envelope for Gemini Vision
          let targetMimeType = mimeType || "image/jpeg";
          if (targetMimeType.includes("svg") || targetMimeType.includes("xml")) {
            targetMimeType = "image/png";
          }

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: [
              {
                inlineData: {
                  mimeType: targetMimeType,
                  data: cleanBase64,
                }
              },
              "Please examine the student ID card in this image and extract 'student_id' and 'full_name' of the student. Return only standard JSON matching the specified schema."
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  student_id: { type: Type.STRING, description: "Extracted ID number (e.g. U10293 or similar)" },
                  full_name: { type: Type.STRING, description: "Extracted first and last name" },
                  confidence: { type: Type.NUMBER, description: "Subjective confidence score from 0 to 1" }
                },
                required: ["student_id", "full_name"]
              }
            }
          });

          const resultText = response.text || "{}";
          console.log("Gemini OCR response:", resultText);
          const parsed = JSON.parse(resultText);
          studentId = parsed.student_id || "";
          fullName = parsed.full_name || "";
          confidence = parsed.confidence || 0.95;
        } catch (gemError) {
          console.error("Gemini Scan Error, falling back to simulated OCR parser:", gemError);
          // Standard simulated fallback if image scan fails
          studentId = "STUD" + Math.floor(100000 + Math.random() * 900000);
          fullName = filename ? filename.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") : "New Enrolled Student";
        }
      } else {
        // Fallback simulated OCR when no real API key is present
        console.log("No GEMINI_API_KEY verified. Using fallback heuristic OCR parsing.");
        const baseNames = ["Sarah Jenkins", "Michael Chang", "Amina Belo", "Lucas Martinez", "Chloe Dupont"];
        const randomIndex = Math.floor(Math.random() * baseNames.length);
        fullName = filename ? filename.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") : baseNames[randomIndex];
        // Clean up file name visual representations
        fullName = fullName
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        
        studentId = "STUD" + Math.floor(2026100 + Math.random() * 900);
      }

      if (!studentId || !fullName) {
        return res.json({
          event_type: "ERROR",
          message: "Could not extract legible student info from the card image. Please make sure the ID card is visible and clear.",
          student_metadata: null,
          attendance_log: null,
          facility_stats: readDB().stats,
          system_flags: { requires_face_capture: false, confidence_score: 0.1 }
        });
      }

      // Check current model database
      const db = readDB();
      const existingStudent = db.students.find((s: any) => s.student_id.toLowerCase() === studentId.toLowerCase());

      if (!existingStudent) {
        // Workflow 1: First-Time Registration Trigger
        // Generate an unlogged student database placeholder needing face capture
        const newStudent = {
          student_id: studentId,
          full_name: fullName,
          is_new_student: true,
          identification_method: "ID_CARD_SCAN",
          requires_face_capture: true,
          registered_at: new Date().toISOString(),
          face_data_url: null,
          photo_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop" // Default avatar
        };

        db.students.push(newStudent);
        writeDB(db);

        return res.json({
          event_type: "REGISTRATION",
          student_metadata: {
            student_id: studentId,
            full_name: fullName,
            is_new_student: true,
            identification_method: "ID_CARD_SCAN"
          },
          attendance_log: null, // Registration requires face capture before check-in logging
          facility_stats: db.stats,
          system_flags: {
            requires_face_capture: true,
            confidence_score: Number(confidence.toFixed(2))
          }
        });
      } else {
        // Student already exists. Log an entry/exit automatic punch directly!
        // Simple toggle state
        const lastLog = [...db.attendance_logs]
          .reverse()
          .find((l: any) => l.student_id === existingStudent.student_id);
        const action = lastLog && lastLog.action === "ENTRY" ? "EXIT" : "ENTRY";

        // Increment stats
        if (action === "ENTRY") {
          db.stats.current_occupancy += 1;
          db.stats.total_entries_today += 1;
        } else {
          db.stats.current_occupancy = Math.max(0, db.stats.current_occupancy - 1);
          db.stats.total_exits_today += 1;
        }

        const logId = "log_" + Date.now();
        const timestamp = new Date().toISOString();
        const imageRef = `${existingStudent.full_name.toLowerCase().replace(/\s+/g, "_")}_punch_${Date.now()}.jpg`;

        const newLog = {
          id: logId,
          student_id: existingStudent.student_id,
          full_name: existingStudent.full_name,
          action,
          timestamp,
          image_reference_captured: imageRef,
          method: "ID_CARD_SCAN",
          confidence_score: 0.98
        };

        db.attendance_logs.push(newLog);
        writeDB(db);

        return res.json({
          event_type: "ATTENDANCE_PUNCH",
          student_metadata: {
            student_id: existingStudent.student_id,
            full_name: existingStudent.full_name,
            is_new_student: false,
            identification_method: "ID_CARD_SCAN"
          },
          attendance_log: {
            action,
            timestamp,
            image_reference_captured: imageRef
          },
          facility_stats: db.stats,
          system_flags: {
            requires_face_capture: existingStudent.requires_face_capture,
            confidence_score: 0.99
          }
        });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message || "Internal ID scanning error." });
    }
  });

  // API Endpoint: Complete Registration by associating a Face Scan
  app.post("/api/register-face", async (req: Request, res: Response) => {
    try {
      const { student_id, face_image } = req.body;
      if (!student_id || !face_image) {
        return res.status(400).json({ error: "Missing student_id or face_image." });
      }

      const db = readDB();
      const studentIndex = db.students.findIndex((s: any) => s.student_id === student_id);

      if (studentIndex === -1) {
        return res.status(404).json({ error: "Student not found in temporary registry." });
      }

      // Associate face photo & clear requirements flag
      db.students[studentIndex].face_data_url = face_image;
      db.students[studentIndex].requires_face_capture = false;

      // Automatically log their FIRST entry on completing face ID registration!
      db.stats.current_occupancy += 1;
      db.stats.total_entries_today += 1;

      const timestamp = new Date().toISOString();
      const imageRef = `${db.students[studentIndex].full_name.toLowerCase().replace(/\s+/g, "_")}_registered.jpg`;

      const newLog = {
        id: "log_" + Date.now(),
        student_id: db.students[studentIndex].student_id,
        full_name: db.students[studentIndex].full_name,
        action: "ENTRY",
        timestamp,
        image_reference_captured: imageRef,
        method: "FACE_RECOGNITION",
        confidence_score: 0.97
      };

      db.attendance_logs.push(newLog);
      writeDB(db);

      res.json({
        event_type: "REGISTRATION",
        student_metadata: {
          student_id: db.students[studentIndex].student_id,
          full_name: db.students[studentIndex].full_name,
          is_new_student: true,
          identification_method: "FACE_RECOGNITION"
        },
        attendance_log: {
          action: "ENTRY",
          timestamp,
          image_reference_captured: imageRef
        },
        facility_stats: db.stats,
        system_flags: {
          requires_face_capture: false,
          confidence_score: 0.98
        }
      });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Endpoint: Face ID Punch (Fallback/Standard face scan)
  app.post("/api/scan-face", async (req: Request, res: Response) => {
    try {
      const { face_image } = req.body;
      if (!face_image) {
        return res.status(400).json({ error: "No face image scan captured." });
      }

      const db = readDB();

      // Find any registered student that has face scan data associated
      const registeredStudents = db.students.filter((s: any) => s.face_data_url && !s.requires_face_capture);

      if (registeredStudents.length === 0) {
        return res.json({
          event_type: "ERROR",
          message: "No students are currently registered with Face ID. Please register a student ID card first.",
          student_metadata: null,
          attendance_log: null,
          facility_stats: db.stats,
          system_flags: { requires_face_capture: false, confidence_score: 0.0 }
        });
      }

      // Simulate a sophisticated face-ID matching matching.
      // In a real device, it extracts vector descriptors. Under sandbox simulation, we match
      // with a random registered student or let the UI specify who was simulated to avoid empty states,
      // Default to picking one registered student
      const matchedStudent = registeredStudents[Math.floor(Math.random() * registeredStudents.length)];

      const lastLog = [...db.attendance_logs]
        .reverse()
        .find((l: any) => l.student_id === matchedStudent.student_id);
      const action = lastLog && lastLog.action === "ENTRY" ? "EXIT" : "ENTRY";

      // Increment stats
      if (action === "ENTRY") {
        db.stats.current_occupancy += 1;
        db.stats.total_entries_today += 1;
      } else {
        db.stats.current_occupancy = Math.max(0, db.stats.current_occupancy - 1);
        db.stats.total_exits_today += 1;
      }

      const timestamp = new Date().toISOString();
      const imageRef = `${matchedStudent.full_name.toLowerCase().replace(/\s+/g, "_")}_face_punch_${Date.now()}.jpg`;

      const newLog = {
        id: "log_" + Date.now(),
        student_id: matchedStudent.student_id,
        full_name: matchedStudent.full_name,
        action,
        timestamp,
        image_reference_captured: imageRef,
        method: "FACE_RECOGNITION",
        confidence_score: 0.95
      };

      db.attendance_logs.push(newLog);
      writeDB(db);

      res.json({
        event_type: "ATTENDANCE_PUNCH",
        student_metadata: {
          student_id: matchedStudent.student_id,
          full_name: matchedStudent.full_name,
          is_new_student: false,
          identification_method: "FACE_RECOGNITION"
        },
        attendance_log: {
          action,
          timestamp,
          image_reference_captured: imageRef
        },
        facility_stats: db.stats,
        system_flags: {
          requires_face_capture: false,
          confidence_score: 0.95
        }
      });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Endpoint: Manual punch for specific existing student (convenience)
  app.post("/api/punch-student", async (req: Request, res: Response) => {
    try {
      const { student_id, method } = req.body;
      const db = readDB();
      const student = db.students.find((s: any) => s.student_id === student_id);

      if (!student) {
        return res.status(404).json({ error: "Student not found." });
      }

      const lastLog = [...db.attendance_logs]
        .reverse()
        .find((l: any) => l.student_id === student.student_id);
      const action = lastLog && lastLog.action === "ENTRY" ? "EXIT" : "ENTRY";

      if (action === "ENTRY") {
        db.stats.current_occupancy += 1;
        db.stats.total_entries_today += 1;
      } else {
        db.stats.current_occupancy = Math.max(0, db.stats.current_occupancy - 1);
        db.stats.total_exits_today += 1;
      }

      const timestamp = new Date().toISOString();
      const imageRef = `${student.full_name.toLowerCase().replace(/\s+/g, "_")}_manual_punch.jpg`;

      const newLog = {
        id: "log_" + Date.now(),
        student_id: student.student_id,
        full_name: student.full_name,
        action,
        timestamp,
        image_reference_captured: imageRef,
        method: method || "ID_CARD_SCAN",
        confidence_score: 1.0
      };

      db.attendance_logs.push(newLog);
      writeDB(db);

      res.json({
        event_type: "ATTENDANCE_PUNCH",
        student_metadata: {
          student_id: student.student_id,
          full_name: student.full_name,
          is_new_student: false,
          identification_method: method || "ID_CARD_SCAN"
        },
        attendance_log: {
          action,
          timestamp,
          image_reference_captured: imageRef
        },
        facility_stats: db.stats,
        system_flags: {
          requires_face_capture: student.requires_face_capture,
          confidence_score: 1.0
        }
      });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Endpoint: Add a new student manually (form-based override)
  app.post("/api/add-student", async (req: Request, res: Response) => {
    try {
      const { student_id, full_name, requires_face } = req.body;
      if (!student_id || !full_name) {
        return res.status(400).json({ error: "Missing required fields." });
      }

      const db = readDB();
      const exists = db.students.find((s: any) => s.student_id === student_id);
      if (exists) {
        return res.status(400).json({ error: "Student ID already exists." });
      }

      const newStudent = {
        student_id,
        full_name,
        is_new_student: true,
        identification_method: "ID_CARD_SCAN",
        requires_face_capture: requires_face !== undefined ? requires_face : true,
        registered_at: new Date().toISOString(),
        face_data_url: null,
        photo_url: `https://images.unsplash.com/photo-${1535713875000 + Math.floor(Math.random() * 9999)}?w=150&h=150&fit=crop`
      };

      db.students.push(newStudent);
      writeDB(db);

      res.json({ success: true, student: newStudent });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Endpoint: Reset Database
  app.post("/api/reset", (req: Request, res: Response) => {
    try {
      const defaultDB = {
        students: [
          {
            student_id: "STUD2026001",
            full_name: "Jane Doe",
            is_new_student: false,
            identification_method: "FACE_RECOGNITION",
            requires_face_capture: false,
            registered_at: "2026-05-15T08:30:00Z",
            face_data_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='40' fill='%234F46E5'/></svg>",
            photo_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop"
          },
          {
            student_id: "STUD2026042",
            full_name: "David Chen",
            is_new_student: false,
            identification_method: "ID_CARD_SCAN",
            requires_face_capture: false,
            registered_at: "2026-05-20T10:15:00Z",
            face_data_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='40' fill='%2310B981'/></svg>",
            photo_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop"
          },
          {
            student_id: "STUD2026108",
            full_name: "Elena Rostova",
            is_new_student: false,
            identification_method: "FACE_RECOGNITION",
            requires_face_capture: false,
            registered_at: "2026-06-01T09:00:00Z",
            face_data_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='40' fill='%23F59E0B'/></svg>",
            photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop"
          }
        ],
        attendance_logs: [
          {
            id: "log_001",
            student_id: "STUD2026001",
            full_name: "Jane Doe",
            action: "ENTRY",
            timestamp: "2026-06-04T08:15:22Z",
            image_reference_captured: "jane_doe_entry_0815.jpg",
            method: "FACE_RECOGNITION",
            confidence_score: 0.96
          },
          {
            id: "log_002",
            student_id: "STUD2026108",
            full_name: "Elena Rostova",
            action: "ENTRY",
            timestamp: "2026-06-04T08:45:10Z",
            image_reference_captured: "elena_rostova_entry_0845.jpg",
            method: "FACE_RECOGNITION",
            confidence_score: 0.94
          },
          {
            id: "log_003",
            student_id: "STUD2026042",
            full_name: "David Chen",
            action: "ENTRY",
            timestamp: "2026-06-04T09:02:44Z",
            image_reference_captured: "david_chen_entry_0902.jpg",
            method: "ID_CARD_SCAN",
            confidence_score: 0.99
          },
          {
            id: "log_004",
            student_id: "STUD2026001",
            full_name: "Jane Doe",
            action: "EXIT",
            timestamp: "2026-06-04T12:30:15Z",
            image_reference_captured: "jane_doe_exit_1230.jpg",
            method: "FACE_RECOGNITION",
            confidence_score: 0.95
          }
        ],
        stats: {
          current_occupancy: 2,
          total_entries_today: 3,
          total_exits_today: 1
        }
      };
      writeDB(defaultDB);
      res.json({ success: true, database: defaultDB });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite Server Integration
  if (process.env.NODE_ENV !== "production") {
    console.log("Integrating Vite in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving build files in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Launch express server
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
});
