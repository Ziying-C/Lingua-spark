import { GoogleGenAI, Type } from '@google/genai';
import { WordCard, Difficulty, LearningPlan, PracticeFeedback, SessionReport, ChatMessage, ResourceSearchResult, ShadowingFeedback, StudyMaterial } from '../types';

const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateVocabulary = async (topic: string, difficulty: Difficulty): Promise<WordCard[]> => {
  const ai = getAiClient();
  const prompt = `Generate 5 useful English vocabulary words related to the topic "${topic}" for a ${difficulty} level learner.
  Return the response strictly as a JSON array. Each object: word, pronunciation, definition, exampleSentence, translation.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              pronunciation: { type: Type.STRING },
              definition: { type: Type.STRING },
              exampleSentence: { type: Type.STRING },
              translation: { type: Type.STRING },
            },
            required: ['word', 'pronunciation', 'definition', 'exampleSentence', 'translation']
          }
        }
      }
    });
    return JSON.parse(response.text!) as WordCard[];
  } catch (error) {
    console.error("Error generating vocabulary:", error);
    return [];
  }
};

export const evaluatePracticeSentence = async (word: string, sentence: string): Promise<PracticeFeedback> => {
    const ai = getAiClient();
    const prompt = `Evaluate sentence "${sentence}" using word "${word}". Return JSON: isCorrect, correctedSentence, feedback.`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    isCorrect: { type: Type.BOOLEAN },
                    correctedSentence: { type: Type.STRING },
                    feedback: { type: Type.STRING }
                }
            }
        }
    });
    return JSON.parse(response.text!) as PracticeFeedback;
};

export const correctGrammar = async (text: string): Promise<{ corrected: string; explanation: string }> => {
  const ai = getAiClient();
  const prompt = `Check grammar for: "${text}". Return JSON: corrected, explanation.`;
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                corrected: { type: Type.STRING },
                explanation: { type: Type.STRING }
            },
            required: ['corrected', 'explanation']
        }
      }
    });
    return JSON.parse(response.text!);
};

export const searchLearningResources = async (query: string): Promise<ResourceSearchResult[]> => {
    const ai = getAiClient();
    const prompt = `Find 3 news/facts and 2 YouTube titles about "${query}". Return JSON array: title, uri, snippet, source.`;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }]
            }
        });
        const text = response.text || '';
        const jsonMatch = text.match(/\[.*\]/s);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch (e) {
        return [];
    }
};

export const generateStudyMaterial = async (context: string, difficulty: Difficulty): Promise<StudyMaterial> => {
  const ai = getAiClient();
  const prompt = `Create a reading passage about "${context}" (Level: ${difficulty}). Identify key vocab/grammar. Return JSON: title, content, difficulty, annotations.`;
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
          responseMimeType: 'application/json',
          responseSchema: {
              type: Type.OBJECT,
              properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  annotations: {
                      type: Type.ARRAY,
                      items: {
                          type: Type.OBJECT,
                          properties: {
                              text: { type: Type.STRING },
                              type: { type: Type.STRING, enum: ['vocabulary', 'grammar'] },
                              explanation: { type: Type.STRING },
                              translation: { type: Type.STRING }
                          },
                          required: ['text', 'type', 'explanation', 'translation']
                      }
                  }
              },
              required: ['title', 'content', 'difficulty', 'annotations']
          }
      }
  });
  return JSON.parse(response.text!) as StudyMaterial;
};

export const evaluateSpeakingPerformance = async (referenceText: string, audioBase64: string): Promise<ShadowingFeedback> => {
    const ai = getAiClient();
    const prompt = `Evaluate pronunciation for text: "${referenceText}". Return JSON: pronunciationScore, fluencyScore, accuracyScore, feedback, mispronouncedWords.`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ inlineData: { mimeType: 'audio/webm', data: audioBase64 } }, { text: prompt }] },
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    pronunciationScore: { type: Type.NUMBER },
                    fluencyScore: { type: Type.NUMBER },
                    accuracyScore: { type: Type.NUMBER },
                    feedback: { type: Type.STRING },
                    mispronouncedWords: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
            }
        }
    });
    return JSON.parse(response.text!) as ShadowingFeedback;
}

export const assessUserLevel = async (userInput: string): Promise<LearningPlan> => {
    const ai = getAiClient();
    const prompt = `Assess English level based on: "${userInput}". Create 4-week plan. Return JSON: level, summary, strengths, weaknesses, recommendedPath.`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    level: { type: Type.STRING, enum: Object.values(Difficulty) },
                    summary: { type: Type.STRING },
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    recommendedPath: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                week: { type: Type.STRING },
                                focus: { type: Type.STRING },
                                activities: { type: Type.ARRAY, items: { type: Type.STRING } }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text!) as LearningPlan;
};

export const suggestConversationTopics = async (topic: string, difficulty: Difficulty): Promise<string[]> => {
    const ai = getAiClient();
    const prompt = `Suggest 3 conversation starters about "${topic}" for ${difficulty}. Return JSON array of strings.`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
    });
    return JSON.parse(response.text!) as string[];
};

export const generateSessionReport = async (transcripts: ChatMessage[]): Promise<SessionReport> => {
    const ai = getAiClient();
    const conversation = transcripts.map(t => `${t.role}: ${t.text}`).join('\n');
    const prompt = `Analyze transcript. Return JSON report: overallScore, vocabularyScore, grammarScore, fluencyScore, feedback, improvements, corrections. Transcript: ${conversation}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    overallScore: { type: Type.NUMBER },
                    vocabularyScore: { type: Type.NUMBER },
                    grammarScore: { type: Type.NUMBER },
                    fluencyScore: { type: Type.NUMBER },
                    feedback: { type: Type.STRING },
                    improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                    corrections: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                original: { type: Type.STRING },
                                improved: { type: Type.STRING },
                                explanation: { type: Type.STRING }
                            }
                        }
                    }
                }
            }
        }
    });
    return JSON.parse(response.text!) as SessionReport;
};

export const getGeminiClient = () => getAiClient();
