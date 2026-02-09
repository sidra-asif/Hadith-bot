import pandas as pd
import glob
import re
import os

def clean_text(text):
    """Normalize text by removing special characters and converting to lowercase."""
    if isinstance(text, str):
        text = re.sub(r'[^A-Za-z\s]', '', text)
        text = text.lower()
    else:
        text = ''
    return text

def load_data(data_dir='data'):
    """
    Load Hadith data from CSV files in the specified directory.
    Cleans and prepares the DataFrame.
    """
    csv_pattern = os.path.join(data_dir, "**", "*.csv")
    csv_files = glob.glob(csv_pattern, recursive=True)
    
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {data_dir}")

    df_list = [pd.read_csv(f) for f in csv_files]
    df = pd.concat(df_list, ignore_index=True)

    # basic cleaning
    df.dropna(subset=['English_Hadith', 'Arabic_Hadith'], inplace=True)
    df = df[df['English_Hadith'].str.strip() != '']
    df = df[df['Arabic_Hadith'].str.strip() != '']

    # apply text cleaning
    df['Cleaned_English_Hadith'] = df['English_Hadith'].apply(clean_text)
    
    return df
