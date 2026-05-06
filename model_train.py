# model_train.py
# This script trains a machine learning model to recognize hand-drawn digits.

import joblib
import numpy as np
from sklearn import datasets, svm
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

def train_model():
    print("Loading dataset...")
    # Load the digits dataset (8x8 pixels)
    digits = datasets.load_digits()
    
    # Flatten the images into a 1D array of 64 features (8*8)
    n_samples = len(digits.images)
    data = digits.images.reshape((n_samples, -1))
    
    # Split into training and testing sets
    X_train, X_test, y_train, y_test = train_test_split(
        data, digits.target, test_size=0.2, shuffle=True
    )
    
    print("Training Support Vector Machine (SVM) model...")
    # Create an SVM classifier
    classifier = svm.SVC(gamma=0.001, C=100.0, probability=True)
    
    # Train the model
    classifier.fit(X_train, y_train)
    
    # Predict on the test set
    predicted = classifier.predict(X_test)
    
    # Calculate accuracy
    accuracy = accuracy_score(y_test, predicted)
    print(f"Model Training Complete. Accuracy: {accuracy:.4f}")
    
    # Save the trained model
    joblib.dump(classifier, 'model.pkl')
    print("Model saved as model.pkl")

if __name__ == "__main__":
    train_model()
