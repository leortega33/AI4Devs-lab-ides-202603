import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createCandidate } from '../../services/candidateService';
import './AddCandidateForm.css';

const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface FormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  education: string;
  workExperience: string;
  cv: FileList;
}

interface AddCandidateFormProps {
  onSuccess: () => void;
  onCancel?: () => void;
}

const AddCandidateForm: React.FC<AddCandidateFormProps> = ({ onSuccess, onCancel }) => {
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>();

  const onSubmit = async (data: FormValues): Promise<void> => {
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    formData.append('email', data.email);
    if (data.phone) formData.append('phone', data.phone);
    if (data.address) formData.append('address', data.address);
    if (data.education) formData.append('education', data.education);
    if (data.workExperience) formData.append('workExperience', data.workExperience);
    if (data.cv?.[0]) formData.append('cv', data.cv[0]);

    try {
      await createCandidate(formData);
      setSuccessMsg('Candidato añadido exitosamente');
      reset();
      onSuccess();
    } catch (err: any) {
      const status = err?.response?.status;
      const code = err?.response?.data?.error?.code;
      if (status === 409 || code === 'CONFLICT') {
        setErrorMsg('Este email ya está registrado en el sistema.');
      } else {
        setErrorMsg('Ocurrió un error al guardar. Intente nuevamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="add-candidate-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2>Add Candidate</h2>

      {successMsg && (
        <p className="form-message form-message--success" role="status">
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p className="form-message form-message--error" role="alert">
          {errorMsg}
        </p>
      )}

      {/* First Name */}
      <div className="form-field">
        <label htmlFor="firstName">First Name *</label>
        <input
          id="firstName"
          type="text"
          aria-describedby={errors.firstName ? 'firstName-error' : undefined}
          aria-invalid={!!errors.firstName}
          {...register('firstName', { required: 'First name is required' })}
        />
        {errors.firstName && (
          <span id="firstName-error" className="field-error" role="alert">
            {errors.firstName.message}
          </span>
        )}
      </div>

      {/* Last Name */}
      <div className="form-field">
        <label htmlFor="lastName">Last Name *</label>
        <input
          id="lastName"
          type="text"
          aria-describedby={errors.lastName ? 'lastName-error' : undefined}
          aria-invalid={!!errors.lastName}
          {...register('lastName', { required: 'Last name is required' })}
        />
        {errors.lastName && (
          <span id="lastName-error" className="field-error" role="alert">
            {errors.lastName.message}
          </span>
        )}
      </div>

      {/* Email */}
      <div className="form-field">
        <label htmlFor="email">Email *</label>
        <input
          id="email"
          type="email"
          aria-describedby={errors.email ? 'email-error' : undefined}
          aria-invalid={!!errors.email}
          {...register('email', {
            required: 'Email is required',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email format' },
          })}
        />
        {errors.email && (
          <span id="email-error" className="field-error" role="alert">
            {errors.email.message}
          </span>
        )}
      </div>

      {/* Phone */}
      <div className="form-field">
        <label htmlFor="phone">Phone</label>
        <input
          id="phone"
          type="tel"
          aria-describedby={errors.phone ? 'phone-error' : undefined}
          aria-invalid={!!errors.phone}
          {...register('phone', {
            pattern: { value: /^\d*$/, message: 'Phone must contain only numbers' },
          })}
        />
        {errors.phone && (
          <span id="phone-error" className="field-error" role="alert">
            {errors.phone.message}
          </span>
        )}
      </div>

      {/* Address */}
      <div className="form-field">
        <label htmlFor="address">Address</label>
        <input id="address" type="text" {...register('address')} />
      </div>

      {/* Education */}
      <div className="form-field">
        <label htmlFor="education">Education</label>
        <textarea id="education" rows={3} {...register('education')} />
      </div>

      {/* Work Experience */}
      <div className="form-field">
        <label htmlFor="workExperience">Work Experience</label>
        <textarea id="workExperience" rows={3} {...register('workExperience')} />
      </div>

      {/* CV Upload */}
      <div className="form-field">
        <label htmlFor="cv">CV (PDF or DOCX, max 5 MB)</label>
        <input
          id="cv"
          type="file"
          accept=".pdf,.docx"
          aria-describedby={errors.cv ? 'cv-error' : undefined}
          aria-invalid={!!errors.cv}
          {...register('cv', {
            validate: (files: FileList) => {
              if (!files?.[0]) return true;
              if (!ALLOWED_TYPES.includes(files[0].type)) {
                return 'Only PDF and DOCX files are accepted';
              }
              if (files[0].size > MAX_SIZE_BYTES) {
                return 'File size must not exceed 5 MB';
              }
              return true;
            },
          })}
        />
        {errors.cv && (
          <span id="cv-error" className="field-error" role="alert">
            {errors.cv.message as string}
          </span>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Guardando...' : 'Guardar'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
};

export default AddCandidateForm;
