import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const datePattern = String.raw`(?:\d{4}-\d{2}-\d{2}|\d{1,2}\s*[/. -]\s*\d{1,2}\s*[/. -]\s*\d{2,4}|\d{1,2}(?:er)?\s+[a-zà-ÿ.]+\s+\d{4})`
const amountPattern = String.raw`(?:\d[\d\s.,]*\d|\d)`
const monthNumbers = {
  jan: '01',
  fev: '02',
  mar: '03',
  avr: '04',
  mai: '05',
  juin: '06',
  juil: '07',
  aou: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
}

const fieldLabels = {
  employeeBirthDate: ['date de naissance', 'né(e) le', 'née le', 'né le'],
  employeeBirthPlace: ['lieu de naissance', 'né(e) à', 'née à', 'né à'],
  employeeNationality: ['nationalité'],
  employeeIdentityNumber: ['numéro de pièce d’identité', "pièce d'identité n°", 'pièce d’identité n°', "pièce d'identité numéro"],
  employeeCnpsNumber: ['n° cnps du salarié', 'numéro cnps du salarié'],
  employeeAddress: ['adresse du salarié', 'domicilié(e) à', 'domiciliée à', 'domicilié à'],
  employeePhone: ['téléphone du salarié', 'téléphone du stagiaire', 'tél.'],
  employeeEmail: ['e-mail du salarié', 'email du salarié', 'e-mail du stagiaire'],
  employerName: ['raison sociale', 'l’employeur :', "l'employeur :", "l'entreprise d’accueil :", "l'entreprise d'accueil :"],
  employerLegalForm: ['forme juridique'],
  employerCapital: ['capital social'],
  employerRccm: ['n° rccm', 'rccm n°', 'rccm numéro'],
  employerTaxNumber: ['n° compte contribuable', 'compte contribuable n°', 'compte contribuable'],
  employerCnpsNumber: ['n° cnps employeur', 'cnps employeur n°', 'numéro cnps employeur'],
  employerAddress: ['siège social :', 'adresse de l’entreprise', "adresse de l'entreprise"],
  employerRepresentative: ['représenté par', 'représentée par', 'représentant de l’employeur'],
  employerRepresentativeTitle: ['fonction du représentant'],
  jobTitle: ['intitulé de la mission', 'emploi occupé', 'poste occupé', 'en qualité de'],
  department: ['service d’affectation', 'direction d’accueil', 'au sein de'],
  workplace: ['lieu de travail', 'travaille à'],
  probationPeriod: ['période d’essai de', "période d'essai de", 'période d’essai :', "période d'essai :"],
  bonusDetails: ['détail des primes', 'primes fixes mensuelles'],
  category: ['catégorie / échelon', 'catégorie'],
  collectiveAgreement: ['convention collective'],
  cddReasonDetails: ['motif du recours au cdd', 'motif de recours au cdd'],
  cddReplacementName: ['salarié remplacé'],
  contractDuration: ['durée du contrat'],
  duties: ['activités confiées :', 'missions suivantes :', 'missions confiées :'],
  supervisorName: ['sous l’autorité de', 'supérieur hiérarchique'],
  paymentMethod: ['mode de paiement'],
  payDay: ['au plus tard le', 'jour de paiement'],
  workSchedule: ['horaires de travail', 'horaires sont'],
  breakDuration: ['pause de'],
  healthPlan: ['mutuelle / assurance maladie'],
  noticePeriod: ['durée du préavis', 'préavis de'],
  nonCompeteDuration: ['pendant', 'durée de la non-concurrence'],
  nonCompeteZone: ['zone géographique'],
  schoolName: ['nom de l’établissement', 'école / université'],
  schoolRepresentative: ['représentant de l’établissement'],
  schoolRepresentativeTitle: ['fonction du représentant de l’établissement'],
  schoolAddress: ['adresse de l’établissement'],
  educationTrack: ['filière'],
  educationLevel: ['niveau d’études'],
  studentNumber: ['matricule étudiant'],
  stageType: ['type de stage'],
  stageDuration: ['durée du stage'],
  targetSkills: ['compétences visées'],
  tutorName: ['tuteur en entreprise'],
  tutorTitle: ['fonction du tuteur'],
  academicRefName: ['référent pédagogique'],
  academicRefTitle: ['fonction du référent pédagogique'],
  stageOtherBenefits: ['restauration / autres', 'autres avantages'],
  insuranceDetails: ['détails de l’assurance', 'détails de l’assurance :'],
  accidentNoticeHours: ['délai de signalement d’un accident'],
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function cleanValue(value) {
  return value
    .replace(/^[\s:：–—-]+/, '')
    .replace(/\s+/g, ' ')
    .replace(/[.;]+$/, '')
    .trim()
}

function captureValue(text, pattern) {
  const match = pattern.exec(text)
  return match ? cleanValue(match[1]) : ''
}

function valueAfterLabel(text, labels) {
  for (const label of labels) {
    const pattern = new RegExp(
      `${escapeRegex(label)}\\s*(?:[:：–—-]\\s*)?([^\\n;]{1,180})`,
      'i',
    )
    const match = pattern.exec(text)
    if (!match) continue
    const value = cleanValue(
      match[1]
        .split(/[,;]|\s{2,}/)[0]
        .split(/\.(?=\s+[A-ZÀ-Þ]|$)/)[0],
    )
    if (value) return value
  }
  return ''
}

function parseDate(value) {
  if (!value) return ''
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

  const numeric = /^(\d{1,2})\s*[/. -]\s*(\d{1,2})\s*[/. -]\s*(\d{2,4})$/.exec(value.trim())
  if (numeric) {
    const year = numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]
    return `${year}-${numeric[2].padStart(2, '0')}-${numeric[1].padStart(2, '0')}`
  }

  const french = /^(\d{1,2})(?:er)?\s+([a-zà-ÿ.]+)\s+(\d{4})$/i.exec(value.trim())
  if (!french) return ''
  const month = french[2].normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const monthKey = month.startsWith('juil') ? 'juil' : month.slice(0, 4)
  const monthNumber = monthNumbers[monthKey] || monthNumbers[month.slice(0, 3)]
  return monthNumber ? `${french[3]}-${monthNumber}-${french[1].padStart(2, '0')}` : ''
}

function dateAfter(text, labels) {
  for (const label of labels) {
    const pattern = new RegExp(`${escapeRegex(label)}\\s*[:：]?\\s*(${datePattern})`, 'i')
    const match = pattern.exec(text)
    if (match) {
      const date = parseDate(match[1])
      if (date) return date
    }
  }
  return ''
}

function amountAfter(text, labels) {
  for (const label of labels) {
    const pattern = new RegExp(
      `${escapeRegex(label)}\\s*(?:(?:est\\s+)?(?:de|à)\\s*|[:：=]\\s*)?(${amountPattern})`,
      'i',
    )
    const match = pattern.exec(text)
    if (!match) continue
    const digits = match[1].replace(/[^\d]/g, '')
    if (digits) return digits
  }
  return ''
}

function employeeNameFromText(text) {
  const match = /(?:LE\s+SALARI[ÉE]|LE\s+STAGIAIRE|nom et prénoms?)\s*:\s*([^,\n;]+)/i.exec(text)
  return match ? cleanValue(match[1]) : ''
}

function contractTypeFromText(text) {
  if (/convention de stage|stagiaire|stage de fin d’études/i.test(text)) return 'STAGE'
  if (/durée indéterminée|\bcd[iî]\b/i.test(text)) return 'CDI'
  if (/durée déterminée|\bcdd\b/i.test(text)) return 'CDD'
  return ''
}

export function parseContractText(text) {
  const type = contractTypeFromText(text)
  const values = {}
  const employeeName = employeeNameFromText(text)
  const contractPeriod = new RegExp(`\\bdu\\s+(${datePattern})\\s+au\\s+(${datePattern})`, 'i').exec(text)

  const startDate = dateAfter(text, ['débute le', 'à compter du', 'prend effet le', 'date de début'])
    || (contractPeriod ? parseDate(contractPeriod[1]) : '')
  const endDate = dateAfter(text, ['prend fin le', 'date de fin'])
    || (contractPeriod ? parseDate(contractPeriod[2]) : '')
  if (startDate) values.startDate = startDate
  if (endDate && type !== 'CDI') values.endDate = endDate

  const jobTitle = valueAfterLabel(text, fieldLabels.jobTitle)
  if (jobTitle) values.jobTitle = jobTitle
  const department = valueAfterLabel(text, fieldLabels.department)
  if (department) values.department = department
  const workplace = valueAfterLabel(text, fieldLabels.workplace)
  if (workplace) values.workplace = workplace
  const probationPeriod = valueAfterLabel(text, fieldLabels.probationPeriod)
  if (probationPeriod) values.probationPeriod = probationPeriod
  const baseSalary = amountAfter(text, ['salaire mensuel brut est de', 'salaire mensuel brut est fixé à', 'salaire de base mensuel'])
  if (baseSalary) values.baseSalaryAmount = baseSalary

  const templateData = {}
  for (const [field, labels] of Object.entries(fieldLabels)) {
    const value = valueAfterLabel(text, labels)
    if (value) templateData[field] = value
  }

  const birthDate = dateAfter(text, fieldLabels.employeeBirthDate)
  if (birthDate) templateData.employeeBirthDate = birthDate
  const birthPlace = captureValue(
    text,
    new RegExp(`né(?:e)?(?:\\(e\\))?\\s+le\\s+${datePattern}\\s+à\\s+([^,.;]+)`, 'i'),
  )
  if (birthPlace) templateData.employeeBirthPlace = birthPlace
  const nationality = captureValue(text, /de nationalité\s+([^,.;]+)/i)
  if (nationality) templateData.employeeNationality = nationality
  const identityNumber = captureValue(
    text,
    /pièce d['’]identité\s*(?:n°|numéro)\s*([^,.;]+)/i,
  )
  if (identityNumber) templateData.employeeIdentityNumber = identityNumber
  const employeeAddress = captureValue(
    text,
    /domicilié(?:e)?(?:\(e\))?\s+à\s+([^,.;]+)/i,
  )
  if (employeeAddress) templateData.employeeAddress = employeeAddress
  const employeeEmail = captureValue(text, /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i)
  if (employeeEmail) templateData.employeeEmail = employeeEmail
  const studentDetails = /étudiant(?:e)?(?:\(e\))?\s+en\s+([^,.;/]+)\s*\/\s*([^,.;]+),?\s+matricule\s+([^,.;]+)/i.exec(text)
  if (studentDetails) {
    templateData.educationTrack = cleanValue(studentDetails[1])
    templateData.educationLevel = cleanValue(studentDetails[2])
    templateData.studentNumber = cleanValue(studentDetails[3])
  }
  const studentPhone = captureValue(text, /contact\s+([^/,\s]+)/i)
  if (studentPhone) templateData.employeePhone = studentPhone

  const stageDuration = /soit\s+(\d{1,2})\s+mois/i.exec(text)
  if (stageDuration) templateData.stageDuration = stageDuration[1]
  const contractDuration = captureValue(text, /pour une durée de\s+([^,.;]+)/i)
  if (contractDuration) templateData.contractDuration = contractDuration
  const cddReasonDetails = captureValue(text, /motif suivant\s*:\s*[^—–,.;]+[—–]\s*([^,.;]+)/i)
  if (cddReasonDetails) templateData.cddReasonDetails = cddReasonDetails

  const employerSection = /(?:l['’]employeur|l['’]entreprise d['’]accueil)\s*:\s*([\s\S]{0,420}?)(?:ci-après|$)/i.exec(text)?.[1] || ''
  const employerAddress = captureValue(
    employerSection,
    /(?:siège social|adresse)\s*:?\s*([^,.;]+)/i,
  )
  if (employerAddress) templateData.employerAddress = employerAddress
  const employerRepresentative = /représenté[e]?\s+par\s+([^,.;]+),\s*([^,.;]+)/i.exec(employerSection)
  if (employerRepresentative) {
    templateData.employerRepresentative = cleanValue(employerRepresentative[1])
    templateData.employerRepresentativeTitle = cleanValue(employerRepresentative[2])
  }
  const schoolSection = /l['’]établissement\s*:\s*([\s\S]{0,300}?)(?:l['’]entreprise|$)/i.exec(text)?.[1] || ''
  const schoolName = captureValue(text, /l['’]établissement\s*:\s*([^,.;]+)/i)
  if (schoolName) templateData.schoolName = schoolName
  const schoolRepresentative = /représenté[e]?\s+par\s+([^,.;]+),\s*([^,.;]+)/i.exec(schoolSection)
  if (schoolRepresentative) {
    templateData.schoolRepresentative = cleanValue(schoolRepresentative[1])
    templateData.schoolRepresentativeTitle = cleanValue(schoolRepresentative[2])
  }
  const schoolAddress = captureValue(schoolSection, /adresse\s+([^,.;]+)/i)
  if (schoolAddress) templateData.schoolAddress = schoolAddress
  if (/stage de fin d’études|stage de fin d'etudes/i.test(text)) {
    templateData.stageType = 'Stage de fin d’études'
  } else if (/stage académique|stage academique/i.test(text)) {
    templateData.stageType = 'Stage académique'
  } else if (/stage de qualification professionnelle/i.test(text)) {
    templateData.stageType = 'Stage de qualification professionnelle'
  }

  const capital = amountAfter(text, fieldLabels.employerCapital)
  if (capital) templateData.employerCapital = capital
  const category = captureValue(
    text,
    /catégorie(?:\s*\/\s*échelon)?\s+([^,.;]+?)(?=\s+de la convention collective|[,.;]|$)/i,
  )
  if (category) templateData.category = category

  const payDay = valueAfterLabel(text, fieldLabels.payDay)
  if (payDay) templateData.payDay = payDay.match(/\d{1,2}/)?.[0] || payDay

  const hours = /(?:durée hebdomadaire est de\s+)?(\d{1,2}(?:[,.]\d+)?)\s*heures?\s*(?:par semaine|hebdomadaires)/i.exec(text)
  if (hours) templateData.weeklyHours = hours[1].replace(',', '.')

  if (/remplacement d’un salarié absent|remplacement d'un salarié absent/i.test(text)) {
    templateData.cddReason = 'REMPLACEMENT'
  } else if (/accroissement temporaire d’activité|accroissement temporaire d'activit/i.test(text)) {
    templateData.cddReason = 'TEMPORARY_INCREASE'
  } else if (/travail saisonnier/i.test(text)) {
    templateData.cddReason = 'SEASONAL'
  } else if (/tâche précise et temporaire|tache precise et temporaire/i.test(text)) {
    templateData.cddReason = 'SPECIFIC_TASK'
  }

  if (/virement bancaire/i.test(text)) templateData.paymentMethod = 'Virement bancaire'
  else if (/mobile money/i.test(text)) templateData.paymentMethod = 'Mobile Money'
  if (/aucune clause de non-concurrence/i.test(text)) templateData.nonCompeteEnabled = 'false'
  else if (/clause de non-concurrence/i.test(text)) templateData.nonCompeteEnabled = 'true'

  if (Object.keys(templateData).length > 0) values.templateData = templateData
  return { type, employeeName, values }
}

export async function extractContractPdf(file) {
  const loadingTask = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const pdf = await loadingTask.promise
    const pageTexts = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      pageTexts.push(content.items.map((item) => item.str).join(' '))
    }

    const text = pageTexts.join('\n').trim()
    if (text.length < 20) {
      throw new Error('Ce PDF ne contient pas de texte sélectionnable. Les PDF scannés nécessitent une saisie manuelle.')
    }
    return parseContractText(text)
  } finally {
    await loadingTask.destroy()
  }
}
