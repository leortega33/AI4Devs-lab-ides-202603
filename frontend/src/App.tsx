import React, { useState } from 'react';
import logo from './logo.svg';
import './App.css';
import AddCandidateButton from './components/candidates/AddCandidateButton';
import AddCandidateForm from './components/candidates/AddCandidateForm';

function App() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
        <p>LTI — Talent Tracking System</p>
        <AddCandidateButton onClick={() => setShowForm(true)} />
      </header>

      {showForm && (
        <main style={{ padding: '2rem' }}>
          <AddCandidateForm
            onSuccess={() => setShowForm(false)}
            onCancel={() => setShowForm(false)}
          />
        </main>
      )}
    </div>
  );
}

export default App;
