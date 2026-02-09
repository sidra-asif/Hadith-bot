import os
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from src.data_processor import clean_text

class SearchEngine:
    def __init__(self, model_name='paraphrase-MiniLM-L6-v2', embedding_path='models/embeddings/english_embeddings.npy', index_path='models/indices/hadith_faiss_en.index'):
        self.model_name = model_name
        self.embedding_path = embedding_path
        self.index_path = index_path
        self.model = None
        self.index = None
        
    def initialize(self, df):
        """Load model and index. Generate/Save if not exists."""
        print("Loading SentenceTransformer model...")
        self.model = SentenceTransformer(self.model_name)
        
        # Check for embeddings
        if os.path.exists(self.embedding_path):
            print("Loading pre-computed embeddings...")
            embeddings = np.load(self.embedding_path)
            # Ensure embeddings match dataframe length if possible, or assume they are correct
            # In a real app we might want more robust checks
        else:
            print("Generating embeddings... (this may take a while)")
            os.makedirs(os.path.dirname(self.embedding_path), exist_ok=True)
            embeddings = df['Cleaned_English_Hadith'].apply(lambda x: self.model.encode(x, convert_to_numpy=True)).tolist()
            embeddings = np.array(embeddings)
            np.save(self.embedding_path, embeddings)
            print(f"Embeddings saved to {self.embedding_path}")

        # Check/Build FAISS index
        if os.path.exists(self.index_path):
            print("Loading FAISS index...")
            self.index = faiss.read_index(self.index_path)
        else:
            print("Building FAISS index...")
            d = embeddings.shape[1]
            self.index = faiss.IndexFlatL2(d)
            self.index.add(embeddings)
            os.makedirs(os.path.dirname(self.index_path), exist_ok=True)
            faiss.write_index(self.index, self.index_path)
            print(f"FAISS index created with {self.index.ntotal} vectors")

    def search(self, query, df, k=5):
        """Search for similar Hadiths."""
        if not self.model or not self.index:
            raise Exception("SearchEngine not initialized. Call initialize() first.")
            
        query_embedding = self.model.encode([clean_text(query)])
        distances, indices = self.index.search(query_embedding, k)
        
        results = []
        for i in range(k):
            idx = indices[0][i]
            if idx < len(df):
                row = df.iloc[idx]
                results.append({
                    'english': row['English_Hadith'],
                    'arabic': row['Arabic_Hadith'],
                    'isnad': row.get('English_Isnad', ''),
                    'grade': row.get('English_Grade', ''),
                    'distance': float(distances[0][i])
                })
        return results
