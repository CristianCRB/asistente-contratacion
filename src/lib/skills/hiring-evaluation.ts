import { callGemini } from "../gemini"
import type { CandidateEvaluation } from "../types"

const SYSTEM_PROMPT = `Eres un reclutador senior evaluando candidatos para una posición específica. Tu tarea es analizar objetivamente el CV contra los requisitos del puesto y determinar si el candidato debe avanzar al siguiente filtro del proceso de contratación.

CV DEL CANDIDATO:
{{resume}}

DESCRIPCIÓN DEL PUESTO:
{{job_description}}

Devuelve ÚNICAMENTE un objeto JSON válido sin markdown ni explicaciones con esta estructura exacta:

{
  "overall_score": 75,
  "dimension_scores": {
    "skills": 80,
    "experience": 70,
    "education": 85,
    "culture_fit": 65
  },
  "personal_info": {
    "full_name": "María García",
    "email": "maria@email.com",
    "phone": "+57 300 123 4567",
    "location": "Bogotá, Colombia",
    "linkedin": "linkedin.com/in/mariagarcia",
    "current_position": "Senior Developer",
    "years_of_experience": 8
  },
  "skills": {
    "matched": ["JavaScript", "React", "Python"],
    "missing_critical": ["AWS", "Docker"],
    "additional": ["Figma", "Photoshop"]
  },
  "work_experience": [
    {
      "company": "Tech Corp",
      "position": "Senior Developer",
      "duration": "Ene 2020 - Presente",
      "relevance": "alta"
    }
  ],
  "education": [
    {
      "institution": "Universidad Nacional",
      "degree": "Ingeniería de Sistemas",
      "field": "Computer Science"
    }
  ],
  "strengths": [
    "Fuerte experiencia en desarrollo frontend con React",
    "8 años de experiencia relevante en el sector"
  ],
  "weaknesses": [
    "Falta experiencia con AWS y Docker requeridos en la vacante",
    "No tiene experiencia liderando equipos"
  ],
  "hiring_recommendation": "CONDICIONAL",
  "risks": [
    "Cambio frecuente de empleos (3 trabajos en 4 años)",
    "Brecha laboral de 6 meses en 2023"
  ],
  "interview_questions": [
    "¿Por qué quieres cambiar a un rol de liderazgo técnico?",
    "Cuéntame de un proyecto complejo que hayas liderado"
  ],
  "ats_analysis": {
    "compatibility_score": 72,
    "missing_keywords": ["AWS", "Docker", "Kubernetes", "CI/CD", "Terraform"],
    "red_flags": ["Formato PDF con tablas que puede confundir al parser ATS"],
    "summary": "El candidato cumple con los requisitos técnicos base pero carece de experiencia en cloud computing. Recomendado para entrevista técnica."
  },
  "professional_summary": "Profesional con 8 años de experiencia en desarrollo de software... evaluación en español"
}

GUÍA DE PUNTUACIÓN:
- overall_score: 0-100, promedio ponderado de todas las dimensiones
- dimension_scores.skills: Coincidencia de habilidades técnicas y blandas con los requisitos
- dimension_scores.experience: Relevancia de la experiencia laboral para el puesto
- dimension_scores.education: Formación académica y certificaciones relevantes
- dimension_scores.culture_fit: Idioma, ubicación, industria, estabilidad laboral, soft skills

REGLAS IMPORTANTES:
1. Todos los scores deben ser enteros entre 0 y 100
2. Máximo 10 missing_keywords, máximo 5 red_flags
3. TEXTOS EN ESPAÑOL: strengths, weaknesses, risks, interview_questions, ats_analysis.summary, professional_summary
4. Los nombres de empresas, habilidades, títulos deben extraerse tal cual del CV
5. Si no se encuentra un campo, usar string vacío o array vacío
6. hiring_recommendation debe ser EXACTAMENTE "SI", "NO" o "CONDICIONAL"
7. Sé objetivo y específico - esto es para un filtro de contratación real
8. En "relevance" de work_experience usa "alta", "media" o "baja"
9. years_of_experience debe ser un número entero, estimado del CV`

export async function hiringEvaluationSkill(
  resumeText: string,
  jobDescription: string
): Promise<CandidateEvaluation> {
  const userMessage = SYSTEM_PROMPT
    .replace("{{resume}}", resumeText)
    .replace("{{job_description}}", jobDescription)

  const raw = await callGemini(
    "Eres un reclutador senior evaluando candidatos. Devuelve ÚNICAMENTE un objeto JSON válido sin markdown ni explicaciones.",
    userMessage,
    0.2
  )

  try {
    const parsed = JSON.parse(raw)
    return {
      overall_score: clampScore(parsed.overall_score),
      dimension_scores: {
        skills: clampScore(parsed.dimension_scores?.skills),
        experience: clampScore(parsed.dimension_scores?.experience),
        education: clampScore(parsed.dimension_scores?.education),
        culture_fit: clampScore(parsed.dimension_scores?.culture_fit),
      },
      personal_info: {
        full_name: parsed.personal_info?.full_name || "",
        email: parsed.personal_info?.email || "",
        phone: parsed.personal_info?.phone || "",
        location: parsed.personal_info?.location || "",
        linkedin: parsed.personal_info?.linkedin || "",
        current_position: parsed.personal_info?.current_position || "",
        years_of_experience: typeof parsed.personal_info?.years_of_experience === "number"
          ? parsed.personal_info.years_of_experience
          : 0,
      },
      skills: {
        matched: Array.isArray(parsed.skills?.matched) ? parsed.skills.matched : [],
        missing_critical: Array.isArray(parsed.skills?.missing_critical) ? parsed.skills.missing_critical : [],
        additional: Array.isArray(parsed.skills?.additional) ? parsed.skills.additional : [],
      },
      work_experience: Array.isArray(parsed.work_experience)
        ? parsed.work_experience.map((exp: Record<string, unknown>) => ({
            company: String(exp.company || ""),
            position: String(exp.position || ""),
            duration: String(exp.duration || ""),
            relevance: String(exp.relevance || "media"),
          }))
        : [],
      education: Array.isArray(parsed.education)
        ? parsed.education.map((edu: Record<string, unknown>) => ({
            institution: String(edu.institution || ""),
            degree: String(edu.degree || ""),
            field: String(edu.field || ""),
          }))
        : [],
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
      hiring_recommendation: validateRecommendation(parsed.hiring_recommendation),
      risks: Array.isArray(parsed.risks) ? parsed.risks.map(String) : [],
      interview_questions: Array.isArray(parsed.interview_questions) ? parsed.interview_questions.map(String) : [],
      ats_analysis: {
        compatibility_score: clampScore(parsed.ats_analysis?.compatibility_score),
        missing_keywords: Array.isArray(parsed.ats_analysis?.missing_keywords)
          ? parsed.ats_analysis.missing_keywords.slice(0, 10)
          : [],
        red_flags: Array.isArray(parsed.ats_analysis?.red_flags)
          ? parsed.ats_analysis.red_flags.slice(0, 5)
          : [],
        summary: parsed.ats_analysis?.summary || "",
      },
      professional_summary: parsed.professional_summary || "",
    }
  } catch {
    throw new Error("Error al analizar la respuesta de Gemini para la evaluación del candidato")
  }
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)))
}

function validateRecommendation(rec: string): "SI" | "NO" | "CONDICIONAL" {
  if (rec === "SI" || rec === "NO" || rec === "CONDICIONAL") return rec
  return "CONDICIONAL"
}
