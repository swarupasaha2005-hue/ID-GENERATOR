interface NameRoleFormProps {
  name: string;
  role: string;
  onNameChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  nameError?: string;
  roleError?: string;
  disabled?: boolean;
}

export function NameRoleForm({ name, role, onNameChange, onRoleChange, nameError, roleError, disabled }: NameRoleFormProps) {
  return (
    <div className="id-form" aria-label="Your details">
      <div className="id-form__field">
        <label htmlFor="builder-name" className="id-form__label">
          NAME
        </label>
        <input
          id="builder-name"
          type="text"
          className="id-form__input"
          placeholder="Your name"
          value={name}
          disabled={disabled}
          onChange={(e) => onNameChange(e.target.value)}
          aria-invalid={!!nameError}
          aria-describedby={nameError ? "builder-name-error" : undefined}
        />
        {nameError && (
          <p id="builder-name-error" className="id-form__error" role="alert">
            {nameError}
          </p>
        )}
      </div>

      <div className="id-form__field">
        <label htmlFor="builder-role" className="id-form__label">
          ROLE
        </label>
        <input
          id="builder-role"
          type="text"
          className="id-form__input"
          placeholder="e.g. Full-Stack · TypeScript"
          value={role}
          disabled={disabled}
          onChange={(e) => onRoleChange(e.target.value)}
          aria-invalid={!!roleError}
          aria-describedby={roleError ? "builder-role-error" : undefined}
        />
        {roleError && (
          <p id="builder-role-error" className="id-form__error" role="alert">
            {roleError}
          </p>
        )}
      </div>
    </div>
  );
}
