import React from 'react';

interface AddCandidateButtonProps {
  onClick: () => void;
}

const AddCandidateButton: React.FC<AddCandidateButtonProps> = ({ onClick }) => (
  <button
    className="add-candidate-btn"
    onClick={onClick}
    aria-label="Add candidate"
  >
    + Add candidate
  </button>
);

export default AddCandidateButton;
