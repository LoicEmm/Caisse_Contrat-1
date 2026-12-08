const paymentMethods = [
  { value: 'Virement bancaire', label: 'Virement bancaire' },
  { value: 'Mobile Money', label: 'Mobile Money' },
]

export const templateFields = {
  STAGE: [
    { key: 'schoolName', label: 'École / université', required: true },
    { key: 'schoolRepresentative', label: 'Représentant de l’établissement', required: true },
    { key: 'schoolRepresentativeTitle', label: 'Fonction du représentant', required: true },
    { key: 'schoolAddress', label: 'Adresse de l’établissement', required: true, wide: true },
    { key: 'educationTrack', label: 'Filière', required: true },
    { key: 'educationLevel', label: 'Niveau d’études', required: true },
    { key: 'studentNumber', label: 'Matricule étudiant', required: true },
    {
      key: 'stageType',
      label: 'Type de stage',
      kind: 'select',
      required: true,
      options: [
        { value: 'Stage de fin d’études', label: 'Stage de fin d’études' },
        { value: 'Stage académique', label: 'Stage académique' },
        { value: 'Stage de qualification professionnelle', label: 'Stage de qualification professionnelle' },
      ],
    },
    { key: 'stageDuration', label: 'Durée du stage (mois)', required: true },
    { key: 'duties', label: 'Activités confiées', kind: 'textarea', required: true, wide: true },
    { key: 'targetSkills', label: 'Compétences visées', kind: 'textarea', required: true, wide: true },
    { key: 'tutorName', label: 'Tuteur en entreprise', required: true },
    { key: 'tutorTitle', label: 'Fonction du tuteur', required: true },
    { key: 'academicRefName', label: 'Référent pédagogique', required: true },
    { key: 'academicRefTitle', label: 'Fonction du référent', required: true },
    { key: 'workSchedule', label: 'Horaires du stage', required: true },
    { key: 'weeklyHours', label: 'Heures par semaine', kind: 'number', required: true },
    { key: 'monthlyGratificationAmount', label: 'Gratification mensuelle (FCFA)', kind: 'number' },
    { key: 'transportAllowanceAmount', label: 'Indemnité de transport (FCFA)', kind: 'number' },
    { key: 'stageOtherBenefits', label: 'Restauration / autres avantages', kind: 'textarea', wide: true },
    { key: 'insuranceDetails', label: 'Détails de l’assurance', kind: 'textarea', wide: true },
    { key: 'accidentNoticeHours', label: 'Délai de signalement d’un accident (heures)', kind: 'number' },
  ],
  CDD: [
    { key: 'employerLegalForm', label: 'Forme juridique', required: true },
    { key: 'employerCapital', label: 'Capital social (FCFA)', kind: 'number', required: true },
    { key: 'employerRccm', label: 'N° RCCM', required: true },
    { key: 'employerTaxNumber', label: 'N° compte contribuable', required: true },
    { key: 'employerCnpsNumber', label: 'N° CNPS employeur', required: true },
    { key: 'employeeBirthPlace', label: 'Lieu de naissance', required: true },
    { key: 'employeeNationality', label: 'Nationalité', required: true },
    { key: 'employeeIdentityNumber', label: 'N° pièce d’identité', required: true },
    { key: 'employeeCnpsNumber', label: 'N° CNPS du salarié' },
    {
      key: 'cddReason',
      label: 'Motif de recours au CDD',
      kind: 'select',
      required: true,
      options: [
        { value: 'REMPLACEMENT', label: 'Remplacement d’un salarié absent' },
        { value: 'TEMPORARY_INCREASE', label: 'Accroissement temporaire d’activité' },
        { value: 'SEASONAL', label: 'Travail saisonnier' },
        { value: 'SPECIFIC_TASK', label: 'Tâche précise et temporaire' },
      ],
    },
    { key: 'cddReplacementName', label: 'Nom du salarié remplacé', requiredWhen: 'replacement' },
    { key: 'cddReasonDetails', label: 'Détail du motif', kind: 'textarea', required: true, wide: true },
    { key: 'contractDuration', label: 'Durée du contrat (ex. 6 mois)', required: true },
    { key: 'category', label: 'Catégorie', required: true },
    { key: 'duties', label: 'Missions confiées', kind: 'textarea', required: true, wide: true },
    { key: 'supervisorName', label: 'Supérieur hiérarchique', required: true },
    { key: 'paymentMethod', label: 'Mode de paiement', kind: 'select', required: true, options: paymentMethods },
    { key: 'payDay', label: 'Jour de paiement (du mois)', kind: 'number', required: true },
    { key: 'weeklyHours', label: 'Heures par semaine', kind: 'number', required: true },
    { key: 'workSchedule', label: 'Horaires de travail', required: true },
    { key: 'breakDuration', label: 'Durée de la pause', required: true },
    { key: 'healthPlan', label: 'Mutuelle / assurance maladie', wide: true },
  ],
  CDI: [
    { key: 'employerLegalForm', label: 'Forme juridique', required: true },
    { key: 'employerCapital', label: 'Capital social (FCFA)', kind: 'number', required: true },
    { key: 'employerRccm', label: 'N° RCCM', required: true },
    { key: 'employerTaxNumber', label: 'N° compte contribuable', required: true },
    { key: 'employerCnpsNumber', label: 'N° CNPS employeur', required: true },
    { key: 'employeeBirthPlace', label: 'Lieu de naissance', required: true },
    { key: 'employeeNationality', label: 'Nationalité', required: true },
    { key: 'employeeIdentityNumber', label: 'N° pièce d’identité', required: true },
    { key: 'employeeCnpsNumber', label: 'N° CNPS du salarié' },
    { key: 'category', label: 'Catégorie / échelon', required: true },
    { key: 'collectiveAgreement', label: 'Convention collective', required: true },
    { key: 'duties', label: 'Missions confiées', kind: 'textarea', required: true, wide: true },
    { key: 'supervisorName', label: 'Supérieur hiérarchique', required: true },
    { key: 'paymentMethod', label: 'Mode de paiement', kind: 'select', required: true, options: paymentMethods },
    { key: 'payDay', label: 'Jour de paiement (du mois)', kind: 'number', required: true },
    { key: 'weeklyHours', label: 'Heures par semaine', kind: 'number', required: true },
    { key: 'workSchedule', label: 'Horaires de travail', required: true },
    { key: 'breakDuration', label: 'Durée de la pause', required: true },
    { key: 'healthPlan', label: 'Mutuelle / assurance maladie', wide: true },
    { key: 'noticePeriod', label: 'Durée du préavis', required: true },
    {
      key: 'nonCompeteEnabled',
      label: 'Prévoir une clause de non-concurrence ?',
      kind: 'select',
      required: true,
      options: [
        { value: 'false', label: 'Non' },
        { value: 'true', label: 'Oui' },
      ],
    },
    { key: 'nonCompeteDuration', label: 'Durée de la non-concurrence', requiredWhen: 'nonCompete' },
    { key: 'nonCompeteZone', label: 'Zone géographique', requiredWhen: 'nonCompete' },
    { key: 'nonCompeteCompensation', label: 'Indemnité mensuelle (FCFA)', kind: 'number', requiredWhen: 'nonCompete' },
  ],
}

export const partyFields = {
  STAGE: [
    { key: 'employerName', label: 'Raison sociale de l’entreprise d’accueil', required: true },
    { key: 'employerRepresentative', label: 'Représentant de l’entreprise', required: true },
    { key: 'employerRepresentativeTitle', label: 'Fonction du représentant', required: true },
    { key: 'employerAddress', label: 'Adresse de l’entreprise', required: true, wide: true },
    { key: 'employerRccm', label: 'N° RCCM de l’entreprise', required: true },
    { key: 'employeeBirthDate', label: 'Date de naissance du stagiaire', kind: 'date', required: true },
    { key: 'employeeAddress', label: 'Adresse du stagiaire', required: true },
    { key: 'employeePhone', label: 'Téléphone du stagiaire', required: true },
    { key: 'employeeEmail', label: 'E-mail du stagiaire' },
    { key: 'signatureDate', label: 'Date prévue de signature', kind: 'date', required: true },
  ],
  CDD: [
    { key: 'employerName', label: 'Raison sociale de l’employeur', required: true },
    { key: 'employerRepresentative', label: 'Représentant de l’employeur', required: true },
    { key: 'employerRepresentativeTitle', label: 'Fonction du représentant', required: true },
    { key: 'employerAddress', label: 'Siège social / adresse', required: true, wide: true },
    { key: 'employeeBirthDate', label: 'Date de naissance', kind: 'date', required: true },
    { key: 'employeeAddress', label: 'Adresse du salarié', required: true },
    { key: 'signatureDate', label: 'Date prévue de signature', kind: 'date', required: true },
  ],
  CDI: [
    { key: 'employerName', label: 'Raison sociale de l’employeur', required: true },
    { key: 'employerRepresentative', label: 'Représentant de l’employeur', required: true },
    { key: 'employerRepresentativeTitle', label: 'Fonction du représentant', required: true },
    { key: 'employerAddress', label: 'Siège social / adresse', required: true, wide: true },
    { key: 'employeeBirthDate', label: 'Date de naissance', kind: 'date', required: true },
    { key: 'employeeAddress', label: 'Adresse du salarié', required: true },
    { key: 'signatureDate', label: 'Date prévue de signature', kind: 'date', required: true },
  ],
}

export function createEmptyContractTemplateData() {
  return {
    weeklyHours: '40',
    workSchedule: 'du lundi au vendredi, de 8h00 à 17h00',
    breakDuration: '1 heure',
    accidentNoticeHours: '48',
    nonCompeteEnabled: 'false',
  }
}

function ContractField({ field, value, required, onChange }) {
  const commonProps = {
    required,
    value: value == null ? '' : String(value),
    onChange: (event) => onChange(field.key, event.target.value),
  }

  return (
    <label className={field.wide ? 'contract-field-wide' : ''} key={field.key}>
      <span>{field.label}{required && <b aria-hidden="true"> *</b>}</span>
      {field.kind === 'textarea' ? (
        <textarea {...commonProps} maxLength="2000" rows="3" />
      ) : field.kind === 'select' ? (
        <select {...commonProps}>
          <option value="">Sélectionner</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : (
        <input
          {...commonProps}
          maxLength={field.kind === 'number' || field.kind === 'date' ? undefined : '200'}
          min={field.kind === 'number' ? '0' : undefined}
          step={field.kind === 'number' ? '1' : undefined}
          type={field.kind || 'text'}
        />
      )}
    </label>
  )
}

export default function ContractTemplateFields({
  type,
  templateData,
  onChange,
  requireFields = true,
  className = '',
}) {
  const renderFields = (fields) => fields.map((field) => {
    if (field.requiredWhen === 'replacement' && templateData.cddReason !== 'REMPLACEMENT') return null
    if (field.requiredWhen === 'nonCompete' && templateData.nonCompeteEnabled !== 'true') return null
    const required = requireFields && (field.required || Boolean(field.requiredWhen))
    return (
      <ContractField
        field={field}
        key={field.key}
        onChange={onChange}
        required={required}
        value={templateData[field.key]}
      />
    )
  })

  return (
    <>
      <fieldset className={`contract-form-section ${className}`.trim()}>
        <legend>Parties et informations d’identité</legend>
        <div className="contract-template-fields">{renderFields(partyFields[type])}</div>
      </fieldset>
      <fieldset className={`contract-form-section ${className}`.trim()}>
        <legend>Informations du modèle {type === 'STAGE' ? 'Stage' : type}</legend>
        <div className="contract-template-fields">{renderFields(templateFields[type])}</div>
      </fieldset>
    </>
  )
}
