# Hidath Bot

Hidath Bot is a professional conversational AI designed to provide accurate and contextual information from Hadith collections. It leverages modern NLP techniques to search through authentic Hadith data and uses Large Language Models (LLMs) to provide helpful responses.

## Features

- **Semantic Search**: Uses `sentence-transformers` and `FAISS` to find the most relevant Hadiths based on user queries.
- **Conversational AI**: Powered by Groq for fast and accurate response generation.
- **Professional UI**: A clean, responsive web interface for interacting with the bot.
- **Session Memory**: Remembers the context of the conversation for a better user experience.

## Tech Stack

- **Backend**: Flask (Python)
- **Frontend**: HTML/CSS/JavaScript
- **Search Engine**: FAISS, Sentence Transformers
- **LLM API**: Groq Cloud API
- **Data Processing**: Pandas, Numpy

## Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd Hidath_bot
   ```

2. **Create a virtual environment**:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**:
   Create a `.env` file in the root directory and add your Groq API key:
   ```env
   GROQ_API_KEY=your_api_key_here
   ```

## Usage

1. **Start the application**:
   ```bash
   python app.py
   ```
2. **Access the bot**:
   Open your browser and navigate to `http://localhost:8000`.

## License

[MIT License](LICENSE) (Optional - you can add a license file later)
