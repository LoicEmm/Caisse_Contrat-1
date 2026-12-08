import { useEffect, useMemo, useState } from 'react'
import {
  createContract,
  archiveContract,
  getContract,
  getContractDocumentAvailability,
  getContractDocuments,
  getContractEmployees,
  getContractHistory,
  getContracts,
  updateContract,
  uploadContractDocument,
} from './contractsApi'
import PageBackButton from '../../components/layout/PageBackButton'
import ContractTemplateDocument from './ContractTemplateDocument'
import ContractTemplateFields, { createEmptyContractTemplateData } from './ContractTemplateFields'
import './ContractsPage.css'

const typeLabels = { STAGE: 'Stage', CDD: 'CDD', CDI: 'CDI' }
const statusLabels = {
  BROUILLON: 'Brouillon',
  ACTIF: 'Actif',
  A_RENOUVELER: 'À renouveler',
  TERMINE: 'Terminé',
  ROMPU: 'Rompu',
}
const dateFormatter = new Intl.DateTimeFormat('fr-FR')

function formatDate(value) {
  return value ? dateFormatter.format(new Date(`${value}T00:00:00`)) : ''
}

function emptyForm() {
  return {
    employeeId: '',
    type: 'CDD',
    startDate: '',
    endDate: '',
    jobTitle: '',
    department: '',
    probationPeriod: '',
    baseSalaryAmount: '',
    monthlyBonusAmount: '',
    workplace: '',
    bonusDetails: '',
    otherBenefits: '',
    templateData: createEmptyContractTemplateData(),
  }
}

function normalizeEmployeeName(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('fr-FR')
    .replace(/\b(m|mme|mademoiselle)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function canEditContract(user, contract) {
  return Boolean(contract)
    && user.role === 'COMPTABLE'
    && contract.employeeId !== user.id
}

function ContractsPage({ currentUser, onNavigate }) {
  const canManage = currentUser.role === 'COMPTABLE'
  const [contracts, setContracts] = useState([])
  const [employees, setEmployees] = useState([])
  const [selectedContract, setSelectedContract] = useState(null)
  const [documents, setDocuments] = useState([])
  const [history, setHistory] = useState([])
  const [previewContract, setPreviewContract] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [isEditing, setIsEditing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isImportingPdf, setIsImportingPdf] = useState(false)
  const [isPdfDragging, setIsPdfDragging] = useState(false)
  const [uploadsEnabled, setUploadsEnabled] = useState(false)
  const [filter, setFilter] = useState({ query: '', type: '', status: '' })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const canViewAllContracts = canManage
  const employeesWithoutContract = useMemo(
    () => employees.filter((employee) => !contracts.some((contract) => contract.employeeId === employee.id)),
    [contracts, employees],
  )

  async function loadPage() {
    setError('')
    setIsLoading(true)
    try {
      const results = await Promise.all([
        getContracts(),
        canManage ? getContractEmployees() : Promise.resolve([]),
        canManage ? getContractDocumentAvailability() : Promise.resolve({ uploadsEnabled: false }),
      ])
      setContracts(results[0])
      setEmployees(results[1])
      setUploadsEnabled(results[2].uploadsEnabled)
      setSelectedContract((current) => results[0].find((item) => item.id === current?.id) || null)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    Promise.all([
      getContracts(),
      canManage ? getContractEmployees() : Promise.resolve([]),
      canManage ? getContractDocumentAvailability() : Promise.resolve({ uploadsEnabled: false }),
    ])
      .then(([loadedContracts, loadedEmployees, availability]) => {
        if (!isMounted) return
        setContracts(loadedContracts)
        setEmployees(loadedEmployees)
        setUploadsEnabled(availability.uploadsEnabled)
        if (!canManage && loadedContracts.length > 0
          && loadedContracts.every((contract) => contract.employeeId === currentUser.id)) {
          selectContract(loadedContracts[0])
        }
      })
      .catch((loadError) => {
        if (isMounted) setError(loadError.message)
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })
    return () => { isMounted = false }
  }, [canManage, currentUser.id])

  useEffect(() => {
    if (previewContract) {
      document.querySelector('.contract-preview-page')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }, [previewContract])

  async function selectContract(contract) {
    setSelectedContract(contract)
    setIsCreating(false)
    setIsEditing(false)
    setError('')
    try {
      const [details, contractDocuments, contractHistory] = await Promise.all([
        getContract(contract.id),
        getContractDocuments(contract.id),
        getContractHistory(contract.id),
      ])
      setSelectedContract(details || contract)
      setDocuments(contractDocuments)
      setHistory(contractHistory)
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  function beginCreate(employeeId = '') {
    const employee = employees.find((item) => item.id === employeeId)
    setSelectedContract(null)
    setDocuments([])
    setHistory([])
    setForm({
      ...emptyForm(),
      employeeId: employee?.id || '',
      department: employee?.department || '',
      jobTitle: employee?.jobTitle || '',
      templateData: {
        ...emptyForm().templateData,
        studentNumber: employee?.employeeId || '',
      },
    })
    setIsCreating(true)
    setIsEditing(false)
    setError('')
    setSuccess('')
    setTimeout(() => {
    const formElement = document.getElementById('contract-form');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 100);
  }

  async function importContractPdf(file) {
    if (!file) return
    if (!file.name.toLocaleLowerCase('fr-FR').endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Déposez un fichier PDF.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Le PDF ne peut pas dépasser 10 Mo.')
      return
    }

    setIsImportingPdf(true)
    setError('')
    setSuccess('')
    try {
      const { extractContractPdf } = await import('./contractPdfImport')
      const imported = await extractContractPdf(file)
      const importedName = normalizeEmployeeName(imported.employeeName)
      const employee = importedName
        ? employees.find((item) => normalizeEmployeeName(`${item.firstName} ${item.lastName}`) === importedName)
          || employees.find((item) => normalizeEmployeeName(`${item.lastName} ${item.firstName}`) === importedName)
        : null
      const existingContract = employee
        ? contracts.find((contract) => contract.employeeId === employee.id)
        : null

      if (existingContract && !canEditContract(currentUser, existingContract)) {
        throw new Error('Ce compte possède déjà un contrat que votre profil ne peut pas modifier.')
      }

      const defaults = emptyForm()
      const initialForm = existingContract
        ? {
            ...defaults,
            employeeId: existingContract.employeeId,
            type: existingContract.type,
            startDate: existingContract.startDate,
            endDate: existingContract.endDate || '',
            jobTitle: existingContract.jobTitle,
            department: existingContract.department,
            probationPeriod: existingContract.probationPeriod || '',
            baseSalaryAmount: existingContract.baseSalaryAmount?.toString() || '',
            monthlyBonusAmount: existingContract.monthlyBonusAmount?.toString() || '',
            workplace: existingContract.workplace || '',
            bonusDetails: existingContract.bonusDetails || '',
            otherBenefits: existingContract.otherBenefits || '',
            templateData: { ...defaults.templateData, ...existingContract.templateData },
          }
        : {
            ...defaults,
            employeeId: employee?.id || '',
            department: employee?.department || '',
            jobTitle: employee?.jobTitle || '',
            templateData: {
              ...defaults.templateData,
              studentNumber: employee?.employeeId || '',
            },
          }
      const { templateData: importedTemplateData = {}, ...importedCoreValues } = imported.values
      const nextForm = {
        ...initialForm,
        ...importedCoreValues,
        employeeId: employee?.id || initialForm.employeeId,
        type: imported.type || existingContract?.type || initialForm.type,
        templateData: { ...initialForm.templateData, ...importedTemplateData },
      }
      if (nextForm.type === 'STAGE' && !nextForm.baseSalaryAmount) nextForm.baseSalaryAmount = '0'

      setSelectedContract(existingContract || null)
      setDocuments([])
      setHistory([])
      setForm(nextForm)
      setIsCreating(!existingContract)
      setIsEditing(Boolean(existingContract))
      const filledCount = Object.values(importedCoreValues).filter(Boolean).length
        + Object.keys(importedTemplateData).length
      const typeNotice = imported.type ? typeLabels[imported.type] : 'type non reconnu'
      const employeeNotice = employee
        ? `Employé sélectionné : ${employee.firstName} ${employee.lastName}.`
        : 'Sélectionnez l’employé dans le formulaire.'
      setSuccess(
        `${filledCount} champ(s) prérempli(s) à partir du PDF (${typeNotice}). ${employeeNotice} Vérifiez les informations avant d’enregistrer.`,
      )
      window.setTimeout(() => {
        document.getElementById('contract-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (importError) {
      setError(importError.message)
    } finally {
      setIsImportingPdf(false)
      setIsPdfDragging(false)
    }
  }

  function beginEdit() {
    if (!selectedContract) return
    setForm({
      employeeId: selectedContract.employeeId,
      type: selectedContract.type,
      startDate: selectedContract.startDate,
      endDate: selectedContract.endDate || '',
      jobTitle: selectedContract.jobTitle,
      department: selectedContract.department,
      probationPeriod: selectedContract.probationPeriod || '',
      baseSalaryAmount: selectedContract.baseSalaryAmount?.toString() || '',
      monthlyBonusAmount: selectedContract.monthlyBonusAmount?.toString() || '',
      workplace: selectedContract.workplace || '',
      bonusDetails: selectedContract.bonusDetails || '',
      otherBenefits: selectedContract.otherBenefits || '',
      templateData: selectedContract.templateData || {},
    })
    setIsEditing(true)
    setIsCreating(false)
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function updateTemplateData(field, value) {
    setForm((current) => ({
      ...current,
      templateData: { ...current.templateData, [field]: value },
    }))
  }

  function changeContractType(type) {
    setForm((current) => ({
      ...current,
      type,
      endDate: type === 'CDI' ? '' : current.endDate,
      baseSalaryAmount: type === 'STAGE'
        ? '0'
        : current.type === 'STAGE' && current.baseSalaryAmount === '0'
          ? ''
          : current.baseSalaryAmount,
      templateData: {
        ...emptyForm().templateData,
        ...current.templateData,
      },
    }))
  }

  function chooseEmployee(employeeId) {
    const employee = employees.find((item) => item.id === employeeId)
    setForm((current) => ({
      ...current,
      employeeId,
      department: employee?.department || current.department,
      jobTitle: employee?.jobTitle || current.jobTitle,
      templateData: {
        ...current.templateData,
        studentNumber: employee?.employeeId || current.templateData.studentNumber || '',
      },
    }))
  }

  function previewCurrentForm() {
    const employee = employees.find((item) => item.id === form.employeeId)
    setPreviewContract({
      ...form,
      employeeName: employee
        ? `${employee.firstName} ${employee.lastName}`
        : selectedContract?.employeeName || '',
      employeeNumber: employee?.employeeId || form.templateData.studentNumber || '',
      templateData: form.templateData || {},
    })
  }

  async function submitContract(event) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      ...form,
      endDate: form.type === 'CDI' ? null : form.endDate || null,
      baseSalaryAmount: form.type === 'STAGE'
        ? 0
        : form.baseSalaryAmount === '' ? null : Number(form.baseSalaryAmount),
      monthlyBonusAmount: form.type === 'STAGE' || form.monthlyBonusAmount === ''
        ? null
        : Number(form.monthlyBonusAmount),
    }
    try {
      const saved = isCreating
        ? await createContract(payload)
        : await updateContract(selectedContract.id, payload)
      await loadPage()
      setSelectedContract(saved)
      setIsCreating(false)
      setIsEditing(false)
      setSuccess(isCreating ? 'Le contrat brouillon a été créé.' : 'Le contrat a été mis à jour.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function submitDocument(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const file = formElement.elements.namedItem('contractDocument').files?.[0]
    if (!file || !selectedContract) return
    setIsSaving(true)
    setError('')
    setSuccess('')
    try {
      await uploadContractDocument(selectedContract.id, file)
      await selectContract(selectedContract)
      await loadPage()
      setSuccess('Le PDF signé a été ajouté comme nouvelle version.')
      formElement?.reset?.()
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function archiveSelectedContract() {
    if (!selectedContract || !canEditContract(currentUser, selectedContract)) return
    if (!window.confirm(`Archiver le contrat de ${selectedContract.employeeName} ? Le contrat et ses documents seront conservés dans l’historique.`)) return
    setIsSaving(true)
    setError('')
    setSuccess('')
    try {
      await archiveContract(selectedContract.id)
      setSelectedContract(null)
      setDocuments([])
      setHistory([])
      await loadPage()
      setSuccess('Contrat archivé ; son historique et ses documents sont conservés.')
    } catch (archiveError) {
      setError(archiveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const visibleContracts = useMemo(() => contracts.filter((contract) => {
    const query = filter.query.trim().toLocaleLowerCase('fr-FR')
    return (!query || `${contract.employeeName} ${contract.jobTitle} ${contract.department}`.toLocaleLowerCase('fr-FR').includes(query))
      && (!filter.type || contract.type === filter.type)
      && (!filter.status || contract.status === filter.status)
  }), [contracts, filter])
  const requireTemplateFields = isCreating
    || Boolean(selectedContract?.templateData && Object.keys(selectedContract.templateData).length > 0)
    || Boolean(isEditing && selectedContract && form.type !== selectedContract.type)

  if (isLoading) {
    return <section className="content-page"><p role="status">Chargement des contrats</p></section>
  }

  return (
    <section className="content-page contracts-page">
      {previewContract ? (
        <section className="contract-preview-page" aria-label="Aperçu du contrat">
          <header className="contract-preview-toolbar">
            <div className="contract-preview-toolbar-copy">
              <p className="eyebrow">APERÇU DU CONTRAT</p>
              <p>Vérifiez le document, puis imprimez-le ou enregistrez-le en PDF.</p>
            </div>
            <div>
              <button type="button" onClick={() => window.print()}>Imprimer / enregistrer en PDF</button>
              <button
                type="button"
                className="contracts-secondary-button"
                onClick={() => setPreviewContract(null)}
              >
                {isCreating || isEditing ? 'Retour au formulaire' : 'Retour au contrat'}
              </button>
            </div>
          </header>
          <div className="contract-preview-page-document">
            <ContractTemplateDocument contract={previewContract} />
          </div>
        </section>
      ) : (
        <>
      <header className="contracts-heading">
        <div>
          <p className="eyebrow">RESSOURCES HUMAINES</p>
          <h1>Contrats de travail</h1>
          <p>{canManage
            ? 'Consultez et gérez les contrats de travail de l’équipe.'
            : canViewAllContracts
              ? 'Consultez les contrats des collaborateurs dont vous êtes responsable.'
              : 'Votre contrat de travail et ses documents signés sont regroupés ici.'}</p>
        </div>
        <div className="contracts-heading-actions">
          <PageBackButton onClick={() => onNavigate?.(currentUser.role === 'ADMINISTRATEUR' ? 'team' : 'overview')}>
            Retour
          </PageBackButton>
          <button type="button" className="contracts-secondary-button" onClick={loadPage}>Actualiser</button>
        </div>
      </header>

      {!uploadsEnabled && canManage && (
        <p className="contracts-warning" role="status">
          Le dépôt des PDF est bloqué tant que ClamAV n'est pas opérationnel ou que la clé de chiffrement des documents n'est pas configurée. Les documents déjà déposés restent consultables.
        </p>
      )}
      {error && <p className="contracts-message is-error" role="alert">{error}</p>}
      {success && <p className="contracts-message is-success" role="status">{success}</p>}

      {canManage && !isCreating && !isEditing && (
        <section
          className={`contract-import-zone${isPdfDragging ? ' is-dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            setIsPdfDragging(true)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPdfDragging(false)
          }}
          onDrop={(event) => {
            event.preventDefault()
            setIsPdfDragging(false)
            importContractPdf(event.dataTransfer.files?.[0])
          }}
        >
          <div>
            <h2>Préremplir un contrat depuis un PDF</h2>
            <p>Déposez le contrat de l’employé ici ou choisissez un fichier PDF (10 Mo maximum).</p>
            <small>Le texte est extrait dans votre navigateur. Le fichier n’est pas envoyé ni ajouté aux documents signés.</small>
          </div>
          <label className="contract-import-button">
            {isImportingPdf ? 'Analyse du PDF…' : 'Choisir un PDF'}
            <input
              accept="application/pdf,.pdf"
              disabled={isImportingPdf}
              onChange={(event) => {
                importContractPdf(event.target.files?.[0])
                event.target.value = ''
              }}
              type="file"
            />
          </label>
        </section>
      )}

      {canManage && (
        <section className="contracts-missing-panel" aria-labelledby="contracts-missing-title">
          <header className="contracts-missing-heading">
            <div>
              <h2 id="contracts-missing-title">Comptes sans contrat</h2>
              <p>Sélectionnez un compte actif pour créer son contrat de travail.</p>
            </div>
            <span>{employeesWithoutContract.length} à traiter</span>
          </header>
          {employeesWithoutContract.length === 0 ? (
            <p className="contracts-empty">Tous les comptes actifs accessibles depuis votre profil ont déjà un contrat.</p>
          ) : (
            <ul className="contracts-missing-list">
              {employeesWithoutContract.map((employee) => (
                <li key={employee.id}>
                  <div>
                    <strong>{employee.firstName} {employee.lastName}</strong>
                    <span>{employee.jobTitle || 'Poste non renseigné'} · {employee.department || 'Service non renseigné'}</span>
                    <small>Identifiant : {employee.employeeId}</small>
                  </div>
                  <button type="button" onClick={() => beginCreate(employee.id)} disabled={isSaving}>
                    Créer le contrat
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {(isCreating || isEditing) && (
        <form className="contract-form" id="contract-form" onSubmit={submitContract}>
          <div className="contract-form-heading">
            <h2>{isCreating ? 'Créer un contrat brouillon' : 'Modifier le contrat'}</h2>
            <button type="button" className="contracts-secondary-button" onClick={() => { setIsCreating(false); setIsEditing(false) }}>
              Retour à la liste
            </button>
          </div>
          {isCreating ? (
            <label>
              Employé
              <select required value={form.employeeId} onChange={(event) => chooseEmployee(event.target.value)}>
                <option value="">Sélectionner un employé</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.firstName} {employee.lastName}  {employee.employeeId}
                  </option>
                ))}
              </select>
            </label>
          ) : <p className="contract-form-employee">{selectedContract?.employeeName}</p>}
          <label>
            Type
            <select required value={form.type} onChange={(event) => changeContractType(event.target.value)}>
              <option value="STAGE">Stage</option><option value="CDD">CDD</option><option value="CDI">CDI</option>
            </select>
          </label>
          <label>
            Date de début
            <input required type="date" value={form.startDate} onChange={(event) => updateForm('startDate', event.target.value)} />
          </label>
          {form.type !== 'CDI' && (
            <label>
              Date de fin
              <input required type="date" value={form.endDate} onChange={(event) => updateForm('endDate', event.target.value)} />
            </label>
          )}
          <label>
            {form.type === 'STAGE' ? 'Intitulé de la mission' : 'Poste'}
            <input required maxLength="160" value={form.jobTitle} onChange={(event) => updateForm('jobTitle', event.target.value)} />
          </label>
          <label>
            {form.type === 'STAGE' ? 'Service / direction d’accueil' : 'Service'}
            <input required maxLength="160" value={form.department} onChange={(event) => updateForm('department', event.target.value)} />
          </label>
          {form.type !== 'STAGE' && (
            <label>
              Lieu de travail
              <input required maxLength="200" value={form.workplace} onChange={(event) => updateForm('workplace', event.target.value)} />
            </label>
          )}
          {form.type !== 'STAGE' && (
            <label>
              Période d’essai
              <input required maxLength="100" value={form.probationPeriod} onChange={(event) => updateForm('probationPeriod', event.target.value)} />
            </label>
          )}
          {form.type !== 'STAGE' && (
            <>
              <label>
                Rémunération de base mensuelle (FCFA)
                <input
                  min="0"
                  required
                  step="1"
                  type="number"
                  value={form.baseSalaryAmount}
                  onChange={(event) => updateForm('baseSalaryAmount', event.target.value)}
                />
              </label>
              <label>
                Primes fixes mensuelles (FCFA)
                <input
                  min="0"
                  step="1"
                  type="number"
                  value={form.monthlyBonusAmount}
                  onChange={(event) => updateForm('monthlyBonusAmount', event.target.value)}
                />
              </label>
              <label className="contract-field-wide">
                Détail des primes et autres avantages
                <textarea
                  maxLength="2000"
                  rows="2"
                  value={form.bonusDetails}
                  onChange={(event) => updateForm('bonusDetails', event.target.value)}
                  placeholder="Transport, logement, ancienneté, rendement…"
                />
              </label>
            </>
          )}
          <ContractTemplateFields
            type={form.type}
            templateData={form.templateData}
            onChange={updateTemplateData}
            requireFields={requireTemplateFields}
          />
          <div className="contract-form-actions">
            <button type="button" className="contracts-secondary-button" onClick={previewCurrentForm}>
              Prévisualiser le modèle
            </button>
            <button type="submit" disabled={isSaving}>{isSaving ? 'Enregistrement…' : 'Enregistrer le brouillon'}</button>
          </div>
        </form>
      )}

      <div className="contracts-layout">
        <div className="contracts-list-panel">
          {canViewAllContracts && <div className="contracts-filters">
            <input
              aria-label="Rechercher un contrat"
              placeholder="Rechercher un employé, un poste…"
              value={filter.query}
              onChange={(event) => setFilter((current) => ({ ...current, query: event.target.value }))}
            />
            <select aria-label="Filtrer par type" value={filter.type} onChange={(event) => setFilter((current) => ({ ...current, type: event.target.value }))}>
              <option value="">Tous les types</option>
              {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select aria-label="Filtrer par statut" value={filter.status} onChange={(event) => setFilter((current) => ({ ...current, status: event.target.value }))}>
              <option value="">Tous les statuts</option>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>}
          {visibleContracts.length === 0 ? (
            <p className="contracts-empty">{canViewAllContracts ? 'Aucun contrat ne correspond à ces filtres.' : 'Aucun contrat n’est rattaché à votre compte.'}</p>
          ) : (
            <ul className="contracts-list">
              {visibleContracts.map((contract) => (
                <li key={contract.id}>
                  <button
                    type="button"
                    className={selectedContract?.id === contract.id ? 'is-selected' : ''}
                    onClick={() => selectContract(contract)}
                  >
                    <strong>{contract.employeeName}</strong>
                    <span>{contract.jobTitle}  {typeLabels[contract.type]}</span>
                    <small>{formatDate(contract.startDate)}  {formatDate(contract.endDate)}</small>
                    <em>{statusLabels[contract.status]}</em>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <article className="contract-detail-panel">
          {!selectedContract ? (
            <div className="contracts-empty"><h2>Sélectionnez un contrat</h2><p>Les informations détaillées apparaîtront ici.</p></div>
          ) : (
            <>
              <header className="contract-detail-heading">
                <div>
                  <p className="eyebrow">{typeLabels[selectedContract.type]}  {statusLabels[selectedContract.status]}</p>
                  <h2>{selectedContract.employeeName}</h2>
                  <p>{selectedContract.jobTitle}  {selectedContract.department}</p>
                </div>
                <div className="contract-detail-actions">
                  <PageBackButton onClick={() => setSelectedContract(null)}>Retour  la liste</PageBackButton>
                  <button
                    type="button"
                    className="contracts-secondary-button"
                    onClick={() => setPreviewContract(selectedContract)}
                  >
                    Prévisualiser / imprimer
                  </button>
                  {canEditContract(currentUser, selectedContract) && (
                    <button type="button" className="contracts-secondary-button" onClick={beginEdit}>Modifier</button>
                  )}
                    {canEditContract(currentUser, selectedContract) && (
                      <button
                        type="button"
                        className="contracts-danger-button"
                        disabled={isSaving}
                        onClick={archiveSelectedContract}
                      >
                        {isSaving ? 'Archivage…' : 'Archiver le contrat'}
                      </button>
                    )}
                </div>
              </header>
              <dl className="contract-facts">
                <div><dt>Date de début</dt><dd>{formatDate(selectedContract.startDate)}</dd></div>
                <div><dt>Date de fin</dt><dd>{formatDate(selectedContract.endDate)}</dd></div>
                <div><dt>Responsable</dt><dd>{selectedContract.supervisorName}</dd></div>
                <div><dt>Période d’essai</dt><dd>{selectedContract.probationPeriod || '—'}</dd></div>
                <div><dt>Lieu de travail</dt><dd>{selectedContract.workplace || ''}</dd></div>
                {selectedContract.type !== 'STAGE' ? (
                  <>
                    <div>
                      <dt>Rémunération de base mensuelle</dt>
                      <dd>{selectedContract.baseSalaryAmount == null
                        ? 'Non renseignée'
                        : `${new Intl.NumberFormat('fr-FR').format(Number(selectedContract.baseSalaryAmount))} FCFA`}</dd>
                    </div>
                    <div>
                      <dt>Primes fixes mensuelles</dt>
                      <dd>{selectedContract.monthlyBonusAmount == null
                        ? 'Aucune renseignée'
                        : `${new Intl.NumberFormat('fr-FR').format(Number(selectedContract.monthlyBonusAmount))} FCFA`}</dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div><dt>Gratification mensuelle</dt><dd>{selectedContract.templateData?.monthlyGratificationAmount ? `${new Intl.NumberFormat('fr-FR').format(Number(selectedContract.templateData.monthlyGratificationAmount))} FCFA` : 'Aucune'}</dd></div>
                    <div><dt>Indemnité de transport</dt><dd>{selectedContract.templateData?.transportAllowanceAmount ? `${new Intl.NumberFormat('fr-FR').format(Number(selectedContract.templateData.transportAllowanceAmount))} FCFA` : 'Aucune'}</dd></div>
                  </>
                )}
                <div><dt>Ancienneté sur le contrat actuel</dt><dd>{formatDate(selectedContract.startDate)} → aujourd’hui</dd></div>
              </dl>
              {(selectedContract.bonusDetails || selectedContract.otherBenefits) && (
                <div className="contract-compensation-details">
                  {selectedContract.bonusDetails && <p><strong>Détail des primes :</strong> {selectedContract.bonusDetails}</p>}
                  {selectedContract.otherBenefits && <p><strong>Indemnités et autres avantages :</strong> {selectedContract.otherBenefits}</p>}
                </div>
              )}
              {selectedContract.internalNotes && (
                <div className="contract-internal-notes"><strong>Notes internes</strong><p>{selectedContract.internalNotes}</p></div>
              )}
              <section className="contract-documents-section">
                <div className="contract-section-heading"><h3>Documents signs</h3><span>{documents.length} version(s)</span></div>
                {canEditContract(currentUser, selectedContract) && (
                  <form className="contract-document-form" onSubmit={submitDocument}>
                    <label>
                      Ajouter un document signé (PDF, 10 Mo maximum)
                      <input name="contractDocument" accept="application/pdf,.pdf" required type="file" disabled={!uploadsEnabled || isSaving} />
                    </label>
                    <button type="submit" disabled={!uploadsEnabled || isSaving}>Ajouter une version</button>
                  </form>
                )}
                {documents.length === 0 ? <p className="contracts-empty">Aucun document signé n'a encore été déposé.</p> : (
                  <ul className="contract-document-list">
                    {documents.map((document) => (
                      <li key={document.id}>
                        <span><strong>Version {document.version}</strong>  {document.fileName}</span>
                        <small>Ajout le {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(document.uploadedAt))} par {document.uploadedByName}</small>
                        <a href={`/api/contracts/${selectedContract.id}/documents/${document.id}/file`} target="_blank" rel="noreferrer">Ouvrir</a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="contract-history-section">
                <h3>Historique</h3>
                {history.length === 0 ? <p className="contracts-empty">Aucune action enregistrée.</p> : (
                  <ul>{history.map((event, index) => (
                    <li key={`${event.action}-${event.occurredAt}-${index}`}>
                      <span>{event.action.replaceAll('_', ' ').toLocaleLowerCase('fr-FR')}</span>
                      <time>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.occurredAt))}</time>
                    </li>
                  ))}</ul>
                )}
              </section>
            </>
          )}
        </article>
      </div>
        </>
      )}
    </section>
  )
}

export default ContractsPage

