import logoDiginFactory from '../../assets/logo_diginfactory.png'
import './ContractTemplateDocument.css'

const valueOrBlank = (value) => value?.trim() || '________________'
const formattedDate = (value) => {
  if (!value) return '________________'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('fr-FR').format(date)
}
const formattedAmount = (value) => {
  if (value == null || value === '') return '________________'
  const amount = Number(value)
  return Number.isFinite(amount) ? `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA` : String(value)
}

function Clause({ number, title, children }) {
  return (
    <section className="contract-template-clause">
      <h2><span>{number}</span>{title}</h2>
      <div>{children}</div>
    </section>
  )
}

function Parties({ contract, data, stage = false }) {
  const employeeLabel = stage ? 'LE STAGIAIRE' : 'LE SALARIÉ'
  const employeeDescription = stage
    ? `${valueOrBlank(contract.employeeName)}, né(e) le ${formattedDate(data.employeeBirthDate)}, étudiant(e) en ${valueOrBlank(data.educationTrack)} / ${valueOrBlank(data.educationLevel)}, matricule ${valueOrBlank(data.studentNumber || contract.employeeNumber)}, domicilié(e) à ${valueOrBlank(data.employeeAddress)}, contact ${valueOrBlank(data.employeePhone)} / ${valueOrBlank(data.employeeEmail)}.`
    : `${valueOrBlank(contract.employeeName)}, né(e) le ${formattedDate(data.employeeBirthDate)} à ${valueOrBlank(data.employeeBirthPlace)}, de nationalité ${valueOrBlank(data.employeeNationality)}, pièce d'identité n° ${valueOrBlank(data.employeeIdentityNumber)}, n° CNPS ${valueOrBlank(data.employeeCnpsNumber)}, domicilié(e) à ${valueOrBlank(data.employeeAddress)}, ci-après « le Salarié ».`

  if (stage) {
    return (
      <section className="contract-template-parties">
        <h2>Entre les soussignés</h2>
        <p><strong>L'ÉTABLISSEMENT :</strong> {valueOrBlank(data.schoolName)}, représenté par {valueOrBlank(data.schoolRepresentative)}, {valueOrBlank(data.schoolRepresentativeTitle)}, adresse {valueOrBlank(data.schoolAddress)}.</p>
        <p><strong>L'ENTREPRISE D'ACCUEIL :</strong> {valueOrBlank(data.employerName)}, représentée par {valueOrBlank(data.employerRepresentative)}, {valueOrBlank(data.employerRepresentativeTitle)}, adresse {valueOrBlank(data.employerAddress)}, RCCM n° {valueOrBlank(data.employerRccm)}.</p>
        <p><strong>{employeeLabel} :</strong> {employeeDescription}</p>
      </section>
    )
  }

  return (
    <section className="contract-template-parties">
      <h2>Entre les soussignés</h2>
      <p><strong>L'EMPLOYEUR :</strong> {valueOrBlank(data.employerName)}, {valueOrBlank(data.employerLegalForm)} au capital de {valueOrBlank(data.employerCapital)} FCFA, RCCM n° {valueOrBlank(data.employerRccm)}, compte contribuable n° {valueOrBlank(data.employerTaxNumber)}, n° CNPS employeur {valueOrBlank(data.employerCnpsNumber)}, siège social : {valueOrBlank(data.employerAddress)}, Abidjan, représentée par {valueOrBlank(data.employerRepresentative)}, {valueOrBlank(data.employerRepresentativeTitle)}, ci-après « l'Employeur ».</p>
      <p><strong>{employeeLabel} :</strong> {employeeDescription}</p>
    </section>
  )
}

function StageClauses({ contract, data }) {
  const gratifications = [
    data.monthlyGratificationAmount && `Gratification mensuelle de ${formattedAmount(data.monthlyGratificationAmount)}`,
    data.transportAllowanceAmount && `Indemnité de transport de ${formattedAmount(data.transportAllowanceAmount)}`,
    data.stageOtherBenefits && `Restauration / autres : ${data.stageOtherBenefits}`,
  ].filter(Boolean)

  return (
    <>
      <Clause number="1" title="Objet">
        <p>La présente convention organise un stage de type {valueOrBlank(data.stageType)} au sein de {valueOrBlank(data.stageDepartment || contract.department)}.</p>
      </Clause>
      <Clause number="2" title="Durée et horaires">
        <p>Le stage débute le {formattedDate(contract.startDate)} et prend fin le {formattedDate(contract.endDate)}, soit {valueOrBlank(data.stageDuration)} mois. Les horaires sont {valueOrBlank(data.workSchedule)}, soit {valueOrBlank(data.weeklyHours)} heures par semaine.</p>
      </Clause>
      <Clause number="3" title="Missions et objectifs pédagogiques">
        <p>Intitulé de la mission : {valueOrBlank(contract.jobTitle)}. Activités confiées : {valueOrBlank(data.duties)}. Compétences visées : {valueOrBlank(data.targetSkills)}. Les missions correspondent au cursus du stagiaire et ne peuvent remplacer un poste permanent.</p>
      </Clause>
      <Clause number="4" title="Encadrement">
        <p>Le tuteur en entreprise est {valueOrBlank(data.tutorName)}, {valueOrBlank(data.tutorTitle)}. Le référent pédagogique de l'établissement est {valueOrBlank(data.academicRefName)}, {valueOrBlank(data.academicRefTitle)}. Le tuteur accueille, guide et évalue le stagiaire ; le référent assure le suivi pédagogique.</p>
      </Clause>
      <Clause number="5" title="Gratification et avantages">
        {gratifications.length === 0
          ? <p>Aucune gratification.</p>
          : <ul>{gratifications.map((item) => <li key={item}>{item}</li>)}</ul>}
      </Clause>
      <Clause number="6" title="Assurance">
        <p>{valueOrBlank(data.insuranceDetails || "L'établissement garantit la couverture du stagiaire en responsabilité civile et accidents. L'entreprise déclare l'avoir assuré pour les risques liés à l'accueil.")} En cas d'accident (sur le lieu de stage ou en trajet), l'entreprise informe l'établissement sous {valueOrBlank(data.accidentNoticeHours || '48')} heures.</p>
      </Clause>
      <Clause number="7" title="Obligations du stagiaire">
        <p>Le stagiaire respecte le règlement intérieur, les horaires, les consignes de sécurité et la confidentialité des informations de l'entreprise. Toute absence est signalée au tuteur. Il remet à l'établissement un rapport de stage dans les délais fixés.</p>
      </Clause>
      <Clause number="8" title="Propriété intellectuelle et confidentialité">
        <p>Les travaux réalisés pendant le stage restent la propriété de l'entreprise, sauf accord écrit contraire. Le stagiaire peut les utiliser dans son rapport après accord de l'entreprise sur les parties confidentielles. Il s'interdit de divulguer toute information confidentielle, pendant et après le stage.</p>
      </Clause>
      <Clause number="9" title="Évaluation et attestation">
        <p>À la fin du stage, le tuteur remplit une fiche d'évaluation et l'entreprise délivre une attestation de stage précisant la durée et la nature des missions.</p>
      </Clause>
      <Clause number="10" title="Interruption du stage">
        <p>Le stage peut être interrompu par accord des trois parties, ou à l'initiative de l'une d'elles en cas de manquement grave, avec information écrite des deux autres.</p>
      </Clause>
      <Clause number="11" title="Embauche à l'issue du stage">
        <p>La présente convention ne crée aucun engagement d'embauche. Une éventuelle embauche donne lieu à un contrat de travail distinct (CDD ou CDI).</p>
      </Clause>
      <Clause number="12" title="Litiges">
        <p>Règlement amiable entre les trois parties ; à défaut, juridictions compétentes d'Abidjan.</p>
      </Clause>
    </>
  )
}

function CddClauses({ contract, data }) {
  const reasonLabels = {
    REMPLACEMENT: 'Remplacement',
    TEMPORARY_INCREASE: "Accroissement temporaire d'activité",
    SEASONAL: 'Travail saisonnier',
    SPECIFIC_TASK: "Exécution d'une tâche précise et temporaire",
  }

  return (
    <>
      <Clause number="1" title="Objet et motif du recours au CDD">
        <p>L'Employeur engage le Salarié en qualité de {valueOrBlank(contract.jobTitle)}, catégorie {valueOrBlank(data.category)}, pour le motif suivant : {reasonLabels[data.cddReason] || valueOrBlank(data.cddReason)}{data.cddReplacementName ? ` de ${data.cddReplacementName}` : ''} — {valueOrBlank(data.cddReasonDetails)}.</p>
      </Clause>
      <Clause number="2" title="Durée">
        <p>Le contrat est conclu pour une durée de {valueOrBlank(data.contractDuration)}, du {formattedDate(contract.startDate)} au {formattedDate(contract.endDate)}. Il peut être renouvelé dans les limites légales, par avenant écrit signé avant l'échéance.</p>
      </Clause>
      <Clause number="3" title="Période d'essai">
        <p>Une période d'essai de {valueOrBlank(contract.probationPeriod)} est prévue.</p>
      </Clause>
      <Clause number="4" title="Fonctions et lieu de travail">
        <p>Le Salarié exerce les missions suivantes : {valueOrBlank(data.duties)} à {valueOrBlank(contract.workplace)}, Abidjan, sous l'autorité de {valueOrBlank(data.supervisorName)}.</p>
      </Clause>
      <Clause number="5" title="Rémunération">
        <p>Le salaire mensuel brut est de {formattedAmount(contract.baseSalaryAmount)}, plus {contract.bonusDetails || contract.otherBenefits || 'aucune prime fixe renseignée'}. Il est payé par {valueOrBlank(data.paymentMethod)} au plus tard le {valueOrBlank(data.payDay)} du mois. Il ne peut être inférieur au SMIG ni au minimum de la catégorie. À l'échéance du contrat, le Salarié perçoit l'indemnité de fin de contrat prévue par la réglementation, calculée sur les rémunérations perçues.</p>
      </Clause>
      <Clause number="6" title="Durée du travail">
        <p>La durée hebdomadaire est de {valueOrBlank(data.weeklyHours)} heures, {valueOrBlank(data.workSchedule)}, pause de {valueOrBlank(data.breakDuration)} comprise. Les heures supplémentaires sont effectuées sur demande de l'Employeur et majorées conformément à la réglementation.</p>
      </Clause>
      <Clause number="7" title="Congés payés">
        <p>Le Salarié acquiert 2,5 jours ouvrables de congés payés par mois de service effectif (30 jours ouvrables par an), sous réserve des dispositions plus favorables de la convention collective.</p>
      </Clause>
      <Clause number="8" title="Protection sociale">
        <p>Le Salarié est déclaré à la CNPS (retraite, prestations familiales, accidents du travail et maladies professionnelles). Les cotisations sont réparties entre l'Employeur et le Salarié selon la loi, la part salariale étant retenue sur le bulletin de paie remis chaque mois. {valueOrBlank(data.healthPlan || 'Mutuelle / assurance maladie de l’entreprise le cas échéant.')}</p>
      </Clause>
      <Clause number="9" title="Confidentialité et propriété intellectuelle">
        <p>Le Salarié s'interdit de divulguer, pendant et après le contrat, toute information confidentielle de l'Employeur (données clients, financières, techniques, codes sources). Les créations réalisées dans le cadre de ses fonctions appartiennent à l'Employeur, dans les limites prévues par la loi.</p>
      </Clause>
      <Clause number="10" title="Données personnelles">
        <p>Les données du Salarié sont traitées pour la gestion du personnel, conformément à la loi n° 2013-450 relative à la protection des données à caractère personnel, sous le contrôle de l'ARTCI. Le Salarié dispose d'un droit d'accès, de rectification et d'opposition.</p>
      </Clause>
      <Clause number="11" title="Règlement intérieur">
        <p>Le Salarié déclare avoir reçu et pris connaissance du règlement intérieur de l'entreprise et s'engage à le respecter.</p>
      </Clause>
      <Clause number="12" title="Fin et rupture anticipée">
        <p>Le contrat prend fin à son terme, sans préavis. Avant le terme, il ne peut être rompu que par accord des parties, en cas de faute lourde, de force majeure ou dans les cas prévus par la loi. Une rupture anticipée injustifiée par l'Employeur ouvre droit à des dommages et intérêts au moins égaux aux salaires restant dus jusqu'au terme.</p>
      </Clause>
      <Clause number="13" title="Après le terme">
        <p>Si la relation se poursuit sans nouveau contrat écrit, le contrat est réputé converti en CDI. À la fin du contrat, le Salarié reçoit un certificat de travail et son solde de tout compte.</p>
      </Clause>
      <Clause number="14" title="Litiges">
        <p>Les parties recherchent une solution amiable, puis une conciliation devant l'Inspection du travail. À défaut, le Tribunal du travail d'Abidjan est compétent. Le droit ivoirien est applicable.</p>
      </Clause>
    </>
  )
}

function CdiClauses({ contract, data }) {
  return (
    <>
      <Clause number="1" title="Engagement">
        <p>L'Employeur engage le Salarié en qualité de {valueOrBlank(contract.jobTitle)}, catégorie {valueOrBlank(data.category)} de la convention collective {valueOrBlank(data.collectiveAgreement)}, à compter du {formattedDate(contract.startDate)}, pour une durée indéterminée.</p>
      </Clause>
      <Clause number="2" title="Fonctions et lieu de travail">
        <p>Le Salarié exerce notamment les missions suivantes : {valueOrBlank(data.duties)}. Il est placé sous l'autorité de {valueOrBlank(data.supervisorName)} et travaille à {valueOrBlank(contract.workplace)}, Abidjan. Il peut être affecté temporairement à un autre site pour les besoins du service.</p>
      </Clause>
      <Clause number="3" title="Période d'essai">
        <p>Le contrat est conclu sous réserve d'une période d'essai de {valueOrBlank(contract.probationPeriod)}, renouvelable une fois par accord écrit des parties, dans la limite prévue par la loi. Pendant l'essai, chaque partie peut rompre le contrat sans indemnité, dans le respect des règles légales.</p>
      </Clause>
      <Clause number="4" title="Rémunération">
        <p>Le salaire mensuel brut est fixé à {formattedAmount(contract.baseSalaryAmount)}, auquel s'ajoutent {contract.bonusDetails || contract.otherBenefits || 'aucune prime fixe renseignée'}. Il est payé par {valueOrBlank(data.paymentMethod)} au plus tard le {valueOrBlank(data.payDay)} de chaque mois et ne peut être inférieur au SMIG ni au minimum de la catégorie. Toute évolution fait l'objet d'un avenant écrit.</p>
      </Clause>
      <Clause number="5" title="Durée du travail">
        <p>La durée hebdomadaire est de {valueOrBlank(data.weeklyHours)} heures, {valueOrBlank(data.workSchedule)}, pause de {valueOrBlank(data.breakDuration)} comprise. Les heures supplémentaires sont effectuées sur demande de l'Employeur et majorées conformément à la réglementation.</p>
      </Clause>
      <Clause number="6" title="Congés payés">
        <p>Le Salarié acquiert 2,5 jours ouvrables de congés payés par mois de service effectif (30 jours ouvrables par an), sous réserve des dispositions plus favorables de la convention collective.</p>
      </Clause>
      <Clause number="7" title="Protection sociale">
        <p>Le Salarié est déclaré à la CNPS (retraite, prestations familiales, accidents du travail et maladies professionnelles). Les cotisations sont réparties entre l'Employeur et le Salarié selon la loi, la part salariale étant retenue sur le bulletin de paie remis chaque mois. {valueOrBlank(data.healthPlan || 'Mutuelle / assurance maladie de l’entreprise le cas échéant.')}</p>
      </Clause>
      <Clause number="8" title="Confidentialité et propriété intellectuelle">
        <p>Le Salarié s'interdit de divulguer, pendant et après le contrat, toute information confidentielle de l'Employeur (données clients, financières, techniques, codes sources). Les créations réalisées dans le cadre de ses fonctions appartiennent à l'Employeur, dans les limites prévues par la loi.</p>
      </Clause>
      <Clause number="9" title="Données personnelles">
        <p>Les données du Salarié sont traitées pour la gestion du personnel, conformément à la loi n° 2013-450 relative à la protection des données à caractère personnel, sous le contrôle de l'ARTCI. Le Salarié dispose d'un droit d'accès, de rectification et d'opposition.</p>
      </Clause>
      <Clause number="10" title="Règlement intérieur">
        <p>Le Salarié déclare avoir reçu et pris connaissance du règlement intérieur de l'entreprise et s'engage à le respecter.</p>
      </Clause>
      <Clause number="11" title="Obligations du Salarié">
        <p>Le Salarié exerce ses fonctions avec loyauté, diligence et professionnalisme. Il s'interdit toute activité concurrente ou susceptible de nuire aux intérêts de l'Employeur pendant la durée du contrat, sauf accord écrit préalable.</p>
      </Clause>
      <Clause number="12" title="Non-concurrence (optionnelle)">
        {data.nonCompeteEnabled === 'true'
          ? <p>Après la rupture, pendant {valueOrBlank(data.nonCompeteDuration)} et sur {valueOrBlank(data.nonCompeteZone)}, le Salarié s'interdit d'exercer une activité concurrente, en contrepartie d'une indemnité mensuelle de {formattedAmount(data.nonCompeteCompensation)}. Cette clause doit être limitée dans le temps, l'espace et l'objet pour être valable.</p>
          : <p>Aucune clause de non-concurrence n'est prévue.</p>}
      </Clause>
      <Clause number="13" title="Rupture du contrat">
        <p>Le contrat peut prendre fin par démission, licenciement (motivé, selon la procédure légale), départ à la retraite, accord des parties ou force majeure. Après la période d'essai, la partie qui rompt respecte un préavis de {valueOrBlank(data.noticePeriod)} fixé par la convention collective. Le licenciement ouvre droit, selon le cas, aux indemnités prévues par la loi. À son départ, le Salarié reçoit son solde de tout compte, un certificat de travail et une attestation d'emploi.</p>
      </Clause>
      <Clause number="14" title="Litiges">
        <p>Les parties recherchent une solution amiable, puis une conciliation devant l'Inspection du travail. À défaut, le Tribunal du travail d'Abidjan est compétent. Le droit ivoirien est applicable.</p>
      </Clause>
      <Clause number="15" title="Dispositions générales">
        <p>Toute modification du présent contrat fait l'objet d'un avenant signé des deux parties.</p>
      </Clause>
    </>
  )
}

export default function ContractTemplateDocument({ contract }) {
  const data = contract.templateData || {}
  const stage = contract.type === 'STAGE'
  const title = stage
    ? 'Convention de stage'
    : contract.type === 'CDD'
      ? 'Contrat de travail à durée déterminée (CDD)'
      : 'Contrat de travail à durée indéterminée (CDI)'
  const note = stage
    ? "Le stage est une période de formation en milieu professionnel. Le stagiaire n'est pas un salarié : il reste sous statut étudiant ou élève. La convention est tripartite (établissement, entreprise, stagiaire). Vérifiez les textes en vigueur sur la gratification."
    : contract.type === 'CDD'
      ? "Le CDD n'est valable que pour une tâche précise et temporaire. Il doit être écrit, indiquer son motif, et sa durée maximale est encadrée par le Code du travail (en principe 2 ans, renouvellement compris : à vérifier). Un CDD utilisé pour un emploi permanent risque d'être requalifié en CDI."
      : "Modèle inspiré du Code du travail ivoirien (loi n° 2015-532 du 20 juillet 2015). Les éléments doivent être complétés. Vérifiez les durées d'essai, de préavis et les minima de salaire avec la convention collective applicable."

  return (
    <article className="contract-template-document" lang="fr">
      <div className="contract-template-brand-strip" aria-hidden="true" />
      <header className="contract-template-header">
        <img src={logoDiginFactory} alt="DIGIN FACTORY" />
        <div>
          <p>RÉPUBLIQUE DE CÔTE D'IVOIRE · UNION – DISCIPLINE – TRAVAIL</p>
          <h1>{title}</h1>
          <span>{stage ? 'Modèle type tripartite' : 'Modèle type'}</span>
        </div>
      </header>
      <p className="contract-template-note"><strong>Note d'utilisation.</strong> {note} Modèle à adapter et à faire valider par un juriste avant tout usage.</p>
      <Parties contract={contract} data={data} stage={stage} />
      <p className="contract-template-agreement">Il a été convenu ce qui suit :</p>
      {stage
        ? <StageClauses contract={contract} data={data} />
        : contract.type === 'CDD'
          ? <CddClauses contract={contract} data={data} />
          : <CdiClauses contract={contract} data={data} />}
      <p className="contract-template-signing">
        Fait à Abidjan, le {formattedDate(data.signatureDate)}, en {stage ? 'trois' : 'deux'} exemplaires originaux.
      </p>
      <footer className={stage ? 'contract-template-signatures is-tripartite' : 'contract-template-signatures'}>
        {stage && <section><strong>L'ÉTABLISSEMENT</strong><span>Signature et cachet</span></section>}
        <section><strong>{stage ? "L'ENTREPRISE" : "L'EMPLOYEUR"}</strong><span>Nom, qualité et cachet</span></section>
        <section><strong>{stage ? 'LE STAGIAIRE' : 'LE SALARIÉ'}</strong><span>« Lu et approuvé »</span></section>
      </footer>
      <p className="contract-template-footer">DIGIN FACTORY · Côte d'Ivoire · Document à compléter et à faire valider avant signature</p>
    </article>
  )
}
