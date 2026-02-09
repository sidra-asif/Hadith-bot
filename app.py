from flask import Flask, render_template, request, jsonify
from flask_cors import CORS

from src.data_processor import load_data
from src.search_engine import SearchEngine
from src.llm_service import LLMService

app = Flask(__name__)
CORS(app)

# Global variables to hold model/data
hadith_df = None
search_engine = None
llm_service = None

@app.before_request
def initialize():
    """Initialize models and data on first request (or startup)."""
    global hadith_df, search_engine, llm_service
    if hadith_df is None:
        try:
            print("Initializing application...")
            hadith_df = load_data()
            print(f"Data loaded: {len(hadith_df)} records")
            
            search_engine = SearchEngine()
            search_engine.initialize(hadith_df)
            
            llm_service = LLMService()
            print("Initialization complete.")
        except Exception as e:
            print(f"Error during initialization: {e}")

# This handles the case where before_request might run multiple times 
# or if we want to force init at import time (optional, but good for local dev)
# We can also just let the first request trigger it, but for a chatbot, 
# it's better to load on startup.
with app.app_context():
    initialize()

# Simple in-memory storage for chat sessions
# In production, use Redis or a database
chat_sessions = {}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    query = data.get('query')
    session_id = data.get('session_id')
    
    if not query:
        return jsonify({'error': 'No query provided'}), 400
    
    # Initialize session if new
    if session_id and session_id not in chat_sessions:
        chat_sessions[session_id] = []
    
    try:
        # 1. Search for relevant Hadiths (increased for better accuracy)
        results = search_engine.search(query, hadith_df, k=15)
        
        # Get history for this session
        history = chat_sessions.get(session_id, []) if session_id else []
        
        # 2. Generate detailed response with history
        answer = llm_service.generate_response(query, results, chat_history=history)
        
        # Update history
        if session_id:
            chat_sessions[session_id].append({"role": "user", "content": query})
            chat_sessions[session_id].append({"role": "assistant", "content": answer})
            
            # Keep history manageable (last 20 messages)
            if len(chat_sessions[session_id]) > 20:
                chat_sessions[session_id] = chat_sessions[session_id][-20:]
        
        return jsonify({
            'answer': answer,
            'sources': results
        })
    except Exception as e:
        print(f"Error processing request: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=8000)
