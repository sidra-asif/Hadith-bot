import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class LLMService:
    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            print("Warning: GROQ_API_KEY not found in .env file.")
            self.client = None
        else:
            self.client = Groq(api_key=api_key)

    def detect_language(self, text):
        """Detect the language of the input text."""
        # Simple language detection based on character sets
        if any('\u0600' <= char <= '\u06FF' for char in text):
            return 'arabic'
        elif any('\u0900' <= char <= '\u097F' for char in text):
            return 'hindi'
        elif any('\u0600' <= char <= '\u06FF' or '\u0750' <= char <= '\u077F' for char in text):
            return 'urdu'
        else:
            return 'english'

    def generate_response(self, query, search_results, language=None, chat_history=None):
        """Generate a response using Groq based on search results and chat history."""
        if not self.client:
            return "Error: Groq API key not configured."

        # Auto-detect language if not provided
        if not language:
            language = self.detect_language(query)

        # Build context with both English and Arabic text
        context_text = "\n\n".join([
            f"HADITH {i+1}:\n"
            f"English: {h['english']}\n"
            f"Arabic: {h['arabic']}\n"
            f"Isnad: {h['isnad']}\n"
            f"Grade: {h['grade']}"
            for i, h in enumerate(search_results)
        ])

        # Language instructions
        language_instructions = {
            'urdu': 'جواب اردو میں دیں۔ (Respond in Urdu)',
            'arabic': 'أجب باللغة العربية (Respond in Arabic)',
            'hindi': 'हिंदी में जवाब दें (Respond in Hindi)',
            'english': 'Respond in English'
        }

        system_prompt = (
            "You are a helpful and knowledgeable AI assistant. "
            "You have specialized knowledge in Islamic Hadith, but you can answer any general question (coding, science, history, casual chat, etc.).\n\n"
            "Guidelines:\n"
            "1. IF the user asks about ISLAM/HADITH:\n"
            "   - Use the provided 'Context' (Hadiths) as your PRIMARY source.\n"
            "   - Start your answer based on these Hadiths.\n"
            "   - If the context doesn't fully answer it, you may use your general Islamic knowledge but mention that it's general knowledge.\n"
            "   - Cite specific Hadith numbers/grades from the context.\n\n"
            "2. IF the user asks a GENERAL QUESTION (e.g., 'How to bake a cake', 'Write python code', 'Hello'):\n"
            "   - Answer helpfully using your general knowledge.\n"
            "   - You do NOT need to mention Hadiths if they are irrelevant.\n"
            "   - Ignore the 'Context' if it is not relevant to the user's general question.\n\n"
            "3. GENERAL BEHAVIOR:\n"
            "   - Be respectful, clear, and helpful.\n"
            "   - Format answers with proper paragraphs and structure.\n"
            f"   - IMPORTANT: {language_instructions.get(language, language_instructions['english'])}"
        )
        
        # Build messages list with history
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add relevant chat history (last 5 exchanges to keep context manageable)
        if chat_history:
            for msg in chat_history[-10:]: # Get last 10 messages
                messages.append({"role": msg["role"], "content": msg["content"]})

        # Add current user message with context
        user_message_content = f"Context:\n{context_text}\n\nQuestion: {query}"
        messages.append({"role": "user", "content": user_message_content})

        try:
            response = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                temperature=0.7,
                max_tokens=2000
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Error generating response: {str(e)}"
