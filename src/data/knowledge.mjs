// Original study notes. Sources are further reading, not a claim of peer review.
const p = 'https://openstax.org/books/psychology-2e/pages/';
const stan = 'https://plato.stanford.edu/entries/';
const sources = {
  dev: ['OpenStax Psychology 2e · Lifespan development', p+'9-summary'],
  att: ['OpenStax Psychology 2e · Stages of development', p+'9-3-stages-of-development'],
  adult: ['Edelstein & Shaver · Avoidant attachment', 'https://adultattachment.faculty.ucdavis.edu/wp-content/uploads/sites/66/2015/09/Edelstein_2004_Avoidant-Attachment_Exploration-of-an-Oxymoron.pdf'],
  mem: ['OpenStax Psychology 2e · Memory', p+'8-summary'],
  learn: ['OpenStax Psychology 2e · Learning', p+'6-summary'],
  mot: ['OpenStax Psychology 2e · Motivation', p+'10-1-motivation'],
  sdt: ['Ryan & Deci (2000) · Self-determination theory', 'https://pubmed.ncbi.nlm.nih.gov/11392867/'],
  social: ['OpenStax Psychology 2e · Social psychology', p+'12-summary'],
  cog: ['OpenStax Psychology 2e · Problem solving', p+'7-3-problem-solving'],
  psych: ['OpenStax Psychology 2e · Psychodynamic perspective', p+'11-2-freud-and-the-psychodynamic-perspective'],
  locus: ['OpenStax Psychology 2e · Learning approaches', p+'11-4-learning-approaches'],
  scarcity: ['APA Monitor · The psychology of scarcity', 'https://www.apa.org/monitor/2014/02/scarcity'],
  impostor: ['Bravata et al. (2020) · Systematic review of impostor phenomenon', 'https://pubmed.ncbi.nlm.nih.gov/31848865/'],
  helpless: ['Maier & Seligman (2016) · Learned helplessness at fifty', 'https://ppc.sas.upenn.edu/sites/default/files/learnedhelplessnessat50.pdf'],
  prison: ['Le Texier (2019) · Debunking the Stanford Prison Experiment', 'https://pubmed.ncbi.nlm.nih.gov/31380664/'],
  soc: ['OpenStax Introduction to Sociology 3e · Theoretical perspectives', 'https://openstax.org/books/introduction-sociology-3e/pages/1-3-theoretical-perspectives-in-sociology'],
  brain: ['OpenStax Psychology 2e · Biological psychology', p+'3-summary'],
  regions: ['OpenStax Psychology 2e · Brain and spinal cord', p+'3-4-the-brain-and-spinal-cord'],
  sleep: ['OpenStax Psychology 2e · Stages of sleep', p+'4-3-stages-of-sleep'],
  clock: ['OpenStax Psychology 2e · Consciousness', p+'4-1-what-is-consciousness'],
  stress: ['OpenStax Psychology 2e · Stress', p+'14-1-what-is-stress'],
  prune: ['Cleveland Clinic · Synaptic pruning', 'https://my.clevelandclinic.org/health/articles/synaptic-pruning'],
  mirror: ['Review · Mirror neurons in humans', 'https://pubmed.ncbi.nlm.nih.gov/18082250/'],
  amyg: ['LeDoux (2000) · Emotion circuits in the brain', 'https://doi.org/10.1146/annurev.neuro.23.1.155'],
  dmn: ['Menon (2023) · Default mode network review', 'https://pubmed.ncbi.nlm.nih.gov/37167968/'],
  lateral: ['APA Monitor · Functional lateralization', 'https://www.apa.org/monitor/2013/11/right-brained.aspx'],
  neurogen: ['Kempermann et al. (2018) · Human adult neurogenesis', 'https://pubmed.ncbi.nlm.nih.gov/29681514/'],
  exist: ['Stanford Encyclopedia of Philosophy · Existentialism', stan+'existentialism/'],
  stoic: ['Stanford Encyclopedia of Philosophy · Stoicism', stan+'stoicism/'],
  util: ['Stanford Encyclopedia of Philosophy · History of utilitarianism', stan+'utilitarianism-history/'],
  contract: ['Stanford Encyclopedia of Philosophy · Social contract', stan+'contractarianism-contemporary/'],
  free: ['Stanford Encyclopedia of Philosophy · Free will', stan+'freewill/'],
  relativ: ['Stanford Encyclopedia of Philosophy · Moral relativism', stan+'moral-relativism/'],
  camus: ['Stanford Encyclopedia of Philosophy · Albert Camus', stan+'camus/'],
  dual: ['Stanford Encyclopedia of Philosophy · Dualism', stan+'dualism/'],
  trolley: ['Stanford Encyclopedia of Philosophy · Doing versus allowing harm', stan+'doing-allowing/'],
  halo: ['Nisbett & Wilson (1977) · The halo effect', 'https://doi.org/10.1037/0022-3514.35.4.250'],
  dopamine: ['Schultz (2016) · Dopamine reward prediction error coding', 'https://doi.org/10.31887/DCNS.2016.18.1/wschultz']
};
const groups = {
  'Psychological concepts': [
    ['Projection','Attributing feelings or impulses one finds difficult to acknowledge in oneself to another person. In psychodynamic theory it is a proposed defensive process.','A person who feels competitive assumes everyone else is competing with them.','A single accusation is not evidence of an unconscious defence; consider alternative explanations.','psych'],
    ['Scarcity mindset','A perception of limited resources can draw attention towards immediate demands and leave less attention for other problems.','A student worried about rent struggles to concentrate on an essay.','Scarcity is often structural, not a personality defect; effects vary by task and setting.','scarcity'],
    ['Impostor phenomenon','Persistent doubts about deserved success despite evidence of competence, often accompanied by fear of being exposed as inadequate.','A high-performing student credits every success to luck.','It is not a stand-alone psychiatric diagnosis; prevalence depends on how it is measured.','impostor'],
    ['Learned helplessness','Exposure to uncontrollable adversity can reduce attempts to change later situations. Contemporary neuroscience emphasizes the protective role of learning control.','After repeated unsolvable tasks, someone stops attempting a new solvable task.','Animal findings do not fully explain human depression or individual responses.','helpless'],
    ['Cognitive dissonance','Festinger proposed that psychologically inconsistent beliefs or actions can create discomfort and motivate changes in attitudes or behaviour.','A student who values honesty rationalizes cheating as necessary.','Discomfort is not the only possible explanation for attitude change.','social'],
    ['Confirmation bias','A tendency to seek, interpret or remember evidence in ways that favour an existing belief.','A researcher notices supportive studies and overlooks contradictory ones.','Pre-registering hypotheses and considering rival explanations can reduce selective reasoning.','cog'],
    ['Attachment theory','Bowlby and Ainsworth examined how caregiving relationships shape security seeking, exploration and expectations of support.','A child returns to a caregiver for comfort before resuming play.','Early experiences matter but do not permanently determine adult relationships.','att'],
    ['Locus of control','Rotter described expectations about whether outcomes depend on one’s actions or external forces such as chance or institutions.','Two students explain a result in terms of preparation versus unpredictable grading.','Internal control is not always realistic or beneficial; distinguish it from self-efficacy.','locus'],
    ['Self-serving bias','People may explain positive outcomes by personal strengths and negative outcomes by outside causes.','A team member credits their own skill for a win but blames resources for a loss.','The pattern varies across cultures, circumstances and individuals.','social'],
    ['Halo effect','An overall impression influences judgments about separate, potentially unrelated characteristics.','A polished speaker is assumed to be unusually competent at research.','Check each characteristic independently rather than inferring it from attractiveness or confidence.','halo']
  ],
  'Neuroscience': [
    ['Neuroplasticity','Experience and biological processes can alter neural connections, activity patterns and network organization over time.','Practising a musical skill changes the way relevant networks work together.','Plasticity is constrained by age, environment and injury; it does not guarantee recovery.','brain'],
    ['Dopamine reward pathways','Dopamine participates in movement, motivation and learning. Some midbrain dopamine neurons signal differences between expected and obtained outcomes.','A surprising reward updates expectations for a cue.','Dopamine is not simply a pleasure chemical; its functions depend on circuit and context.','dopamine'],
    ['Mirror neurons','Initially identified in macaques, these cells respond during both certain actions and observation of related actions.','Neural activity changes while reaching for an object and observing someone reach.','Human imaging cannot by itself establish single-neuron mirroring or prove an empathy mechanism.','mirror'],
    ['Amygdala hijack','A popular metaphor for rapid emotional responding that can compete with deliberate attention and regulation.','A sudden unexpected criticism briefly disrupts thoughtful responding.','The amygdala is part of interacting circuits; it does not literally switch off the rational brain.','amyg'],
    ['Default mode network','A distributed set of brain regions implicated in self-related thinking, autobiographical memory and internally directed cognition.','While waiting quietly, a person revisits a past conversation.','The network is not exclusively active during rest and is not a single dedicated daydreaming centre.','dmn'],
    ['Synaptic pruning','Development includes the selective elimination and remodeling of some synaptic connections alongside strengthening of others.','Some neural connections are refined as developing circuits become specialized.','Pruning is not a simple delete-unused rule or an exclusively adolescent event.','prune'],
    ['Brain lateralisation','Some cognitive processes show asymmetrical specialization across the cerebral hemispheres, with both sides working together.','Language processing is often more left-lateralised.','People cannot be reliably classified into left-brained and right-brained personality types.','lateral'],
    ['Neurogenesis','The production of new neurons occurs robustly during development and in certain adult animal brain regions.','Researchers examine newly generated cells in the hippocampus.','The extent and functional significance of adult human hippocampal neurogenesis remain debated.','neurogen'],
    ['Fight-or-flight response','Threat can activate sympathetic and hormonal stress responses, preparing the body for action.','A sudden alarm increases alertness and heart rate.','Freezing and other responses also occur; bodily arousal alone cannot identify a particular emotion.','stress'],
    ['Cortisol regulation','The hypothalamic–pituitary–adrenal axis regulates cortisol through hormonal signalling and feedback, with a daily rhythm.','Cortisol levels often rise around waking and may change during a stressful task.','A single measurement is not a diagnosis of chronic stress or a mental disorder.','stress'],
    ['Neurotransmitters','Chemical messengers released by neurons bind to receptors and influence signalling in target cells.','Acetylcholine transmits signals at the neuromuscular junction.','Effects depend on receptor subtype and circuit; no one transmitter explains a complex behaviour.','brain'],
    ['Amygdala','A collection of nuclei involved in evaluating biologically relevant information, associative learning and emotional memory.','A learned warning cue evokes changes in attention and bodily response.','It contributes to many functions beyond fear.','amyg'],
    ['Hippocampus','A medial temporal structure important for forming new episodic memories and representing spatial and contextual information.','Recalling where you met a classmate requires retrieving contextual details.','It is not the storage site for all long-term memory.','mem']
  ],
  'Development': [
    ['Jean Piaget','Proposed that children actively construct knowledge, with changes in reasoning across sensorimotor, preoperational, concrete operational and formal operational stages.','A child gradually learns that liquid quantity stays the same despite a change in container shape.','Abilities can emerge earlier than the stage model predicts and depend on task demands.','dev'],
    ['Erik Erikson','Outlined eight psychosocial challenges across the lifespan, including identity and intimacy.','An adolescent explores values and social roles.','The sequence and meaning of challenges can vary culturally and need not follow rigid ages.','dev'],
    ['Lawrence Kohlberg','Described levels of moral reasoning from consequences and social norms to abstract principles, based on explanations of moral dilemmas.','Two people make the same moral decision for different reasons.','Reasoning is not identical to actual behaviour; cultural and care-oriented critiques matter.','dev'],
    ['Lev Vygotsky','Emphasized social interaction, language and culture. The zone of proximal development describes tasks achievable with support but not yet independently.','A peer guides a learner through a difficult statistics problem before withdrawing help.','Support must fit the learner and context; the zone is not a fixed numerical trait.','dev'],
    ['Secure attachment','In adult attachment research, lower anxiety and avoidance generally correspond to greater comfort with intimacy and dependence.','A person can ask for reassurance and also pursue independent goals.','Patterns are dimensional and relationship-sensitive, not fixed identity labels.','adult'],
    ['Avoidant attachment','Higher attachment avoidance is associated with discomfort relying on others and strategies that downplay dependence.','Someone withdraws when an emotionally close conversation becomes difficult.','One instance of needing space does not establish an attachment pattern.','adult'],
    ['Anxious attachment','Higher attachment anxiety is associated with worries about rejection and uncertainty about another person’s availability.','A delayed message prompts repeated checking and concern.','Avoid diagnosing a person from messaging habits; context and other explanations matter.','adult']
  ],
  'Memory': [
    ['Sensory memory','Very brief persistence of sensory information after stimulation, with different durations across visual and auditory systems.','A fading visual trace helps integrate successive visual inputs.','Duration depends on the experimental task and modality.','mem'],
    ['Short-term and working memory','Short-term memory describes temporary retention; working memory includes maintaining and manipulating information for a current goal.','Holding a number in mind while calculating an answer.','The terms are related but not interchangeable; capacity is limited and context-dependent.','mem'],
    ['Explicit long-term memory','Consciously accessible knowledge includes autobiographical events (episodic) and general facts (semantic).','Remembering a seminar versus remembering the definition of reinforcement.','Recall reconstructs experience and can be inaccurate.','mem'],
    ['Implicit long-term memory','Previous experience can affect behaviour without deliberate recollection, including skills, priming and some conditioning.','An experienced typist types without naming each key position.','Implicit memory includes multiple distinct processes, not one unitary system.','mem']
  ],
  'Learning and motivation': [
    ['Ivan Pavlov · Classical conditioning','Learning that one event predicts another, allowing a previously neutral cue to elicit a learned response.','A tone paired with food eventually elicits salivation.','Temporal prediction matters, not just repeatedly presenting two events together.','learn'],
    ['Unconditioned stimulus','A stimulus that evokes a response without the specific association being learned.','Food in the mouth naturally evokes salivation.','Unconditioned does not mean that every person responds identically in every context.','learn'],
    ['Conditioned stimulus','A cue that acquires the ability to elicit a conditioned response through association.','A tone previously paired with food evokes salivation.','The cue is distinct from the conditioned response itself.','learn'],
    ['Extinction','Repeated exposure to a conditioned cue without its predicted outcome can reduce the learned response.','A tone repeatedly presented without food evokes less salivation.','Extinction often involves new learning; spontaneous recovery can occur.','learn'],
    ['B. F. Skinner · Operant conditioning','Consequences alter the future probability of behaviour; reinforcement increases behaviour and punishment decreases it.','Feedback following a study exercise changes how often a student practises.','A consequence is defined by its observed effect, not the giver’s intention.','learn'],
    ['Positive reinforcement','Adding a consequence after a behaviour increases the future likelihood of that behaviour.','Praise after contributing leads a student to participate more often.','Positive means addition, not moral approval.','learn'],
    ['Negative reinforcement','Removing or preventing an aversive condition increases the future likelihood of a behaviour.','Fastening a seatbelt stops a warning tone, increasing buckling.','Negative reinforcement is not punishment because the behaviour increases.','learn'],
    ['Punishment','A consequence reduces the future likelihood of a behaviour; it may involve adding or removing a stimulus.','Losing access to an optional privilege decreases a particular behaviour.','Ethical considerations, unintended effects and alternative teaching strategies matter.','learn'],
    ['Abraham Maslow · Hierarchy of needs','Maslow organized motives around bodily needs, safety, belonging, esteem and self-actualization.','A student seeks friendship as well as academic growth.','The strict universal sequence is not established; people pursue multiple motives simultaneously.','mot'],
    ['Drive reduction theory','Hull’s approach explained some motivated behaviour as reducing biological need states.','Drinking water relieves thirst.','Curiosity, play and novelty seeking cannot all be explained by restoring physiological balance.','mot'],
    ['Self-determination theory','Deci and Ryan distinguish forms of motivation and emphasize autonomy, competence and relatedness as psychological needs.','A student chooses a meaningful project with appropriate feedback and supportive peers.','Autonomy means volition, not necessarily independence; motivation can be supported by structure.','sdt']
  ],
  'Social psychology and sociology': [
    ['Solomon Asch · Conformity','Line-judgment studies examined how unanimous group judgments can influence an individual’s public response.','A person doubts an obvious answer after hearing unanimous contrary answers.','Conformity varies with group size, unanimity, culture and task; not everyone conforms.','social'],
    ['Stanley Milgram · Obedience','Laboratory studies investigated willingness to comply with an authority’s instructions even when those instructions conflict with moral concerns.','A worker follows a supervisor’s instruction despite reservations.','The studies raise serious ethical issues; results depend on context and interpretation.','social'],
    ['Philip Zimbardo · Stanford prison study','A highly publicized simulation was interpreted as evidence that institutional roles can shape behaviour.','Expectations and authority structures may influence conduct in an institution.','Archival critiques reveal methodological flaws, demand characteristics and coaching; treat it as contested, not proof.','prison'],
    ['Bibb Latané and John Darley · Bystander effect','The presence of others can reduce individual intervention under some circumstances, through diffusion of responsibility and shared uncertainty.','People in a crowd wait for someone else to report an ambiguous incident.','Effects vary with perceived danger, relationships and shared identity; crowds can also help.','social'],
    ['Fundamental attribution error','Observers sometimes overemphasize dispositions and underweight situational constraints when interpreting another person’s behaviour.','A late student is labelled careless without knowing their bus was cancelled.','Cultural and informational contexts influence attribution patterns.','social'],
    ['Social facilitation','The presence of other people can improve performance of dominant or well-practised responses while impeding difficult or unfamiliar tasks.','An experienced reader performs smoothly before an audience, while a beginner struggles.','Evaluation apprehension, task difficulty and audience conditions matter.','social'],
    ['Structural functionalism','A sociological perspective examining the interdependence and consequences of institutions for the wider social system.','Schools transmit knowledge, norms and roles.','An emphasis on stability can overlook inequality, conflict and change.','soc'],
    ['Conflict theory','Examines how unequal access to resources and power shapes social arrangements and competing interests.','Access to educational opportunities varies with economic resources.','Not every interaction is best explained by conflict; cooperation also matters.','soc'],
    ['Symbolic interactionism','A micro-level perspective on how meanings emerge and change through social interaction and interpretation.','The meaning of a professional title changes across groups and contexts.','It can understate large-scale structures unless combined with macro-level analysis.','soc']
  ],
  'Sleep and consciousness': [
    ['REM sleep','A sleep stage characterized by rapid eye movements, distinctive neural activity and reduced skeletal muscle tone.','Vivid dreaming often occurs during REM sleep.','Dreaming also occurs in NREM, and memory processing is not exclusive to REM.','sleep'],
    ['Circadian rhythm','An approximately 24-hour biological timing system coordinated by clocks including the suprachiasmatic nucleus and synchronized by environmental cues.','Light exposure and travel across time zones can shift sleep timing.','The rhythm is not identical to the pressure for sleep accumulated during wakefulness.','clock'],
    ['NREM sleep stages','Modern staging distinguishes N1, N2 and N3; N3 is slow-wave sleep and includes older stages 3 and 4.','N2 includes sleep spindles; N3 has prominent slow waves.','Sleep cycles vary and stages have overlapping physiological functions.','sleep']
  ],
  'Philosophy': [
    ['Existentialism','A family of philosophical approaches concerned with situated freedom, responsibility, authenticity and the formation of meaning.','A person reflects on values when deciding between socially approved and personally meaningful careers.','It is a diverse tradition, not a single psychological treatment or empirical theory.','exist'],
    ['Stoicism','An ancient philosophical tradition centring virtue, reason and judgments about what is within one’s agency.','A person distinguishes their own response from other people’s opinions.','Stoicism does not require denying emotion or tolerating harmful circumstances.','stoic'],
    ['Nihilism','A family of positions questioning or denying particular foundations, such as objective value or inherent meaning.','A thinker asks whether moral value exists independently of human practices.','Different forms of nihilism should not be conflated with low mood or hopelessness.','exist'],
    ['Utilitarianism','A consequentialist ethical tradition that evaluates actions or rules by their impact on overall welfare.','A committee compares policies by their consequences for everyone affected.','Questions about measurement, distribution and individual rights challenge simple aggregation.','util'],
    ['Social contract','Political philosophy that explores how agreed rules or hypothetical agreements justify social obligations and institutions.','Citizens consider fair terms for cooperation.','The contract may be hypothetical, and actual agreement can be unequal or coerced.','contract'],
    ['Determinism versus free will','Debates whether causal determination is compatible with freedom and moral responsibility; compatibilists and incompatibilists differ.','A decision can be examined in light of background causes and a person’s reasons.','Neuroscience experiments alone do not resolve the philosophical definitions of freedom.','free'],
    ['Moral relativism','A family of metaethical positions linking moral truth or justification to frameworks or standards rather than a single universal standard.','Groups disagree about which social obligations are fundamental.','Observed disagreement alone does not logically establish relativism or tolerance.','relativ'],
    ['Absurdism','Associated with Camus, the absurd concerns tension between human longing for meaning and a world that supplies no guaranteed answer.','Someone continues pursuing commitments without expecting ultimate cosmic certainty.','It is a philosophical perspective, not a diagnosis or a claim that nothing matters.','camus'],
    ['Dualism versus materialism','Mind–body dualism treats mental and physical reality as fundamentally distinct in some respect; physicalism locates mental phenomena within the physical world.','Philosophers debate whether conscious experience is fully explained by neural processes.','Each position has variants; correlations between brain and mind do not settle all metaphysical questions.','dual'],
    ['Trolley problem','A thought experiment contrasts moral judgments about causing and allowing harm, intention and consequences.','People evaluate alternative interventions in an imagined unavoidable emergency.','Responses depend on framing and do not directly reveal stable character or real-world conduct.','trolley']
  ]
};
export const categories = Object.keys(groups);
export const concepts = categories.flatMap(category => groups[category].map(([title, explanation, example, caution, source]) => ({
  id: title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  title, category, explanation, example, caution, source: { label: sources[source][0], url: sources[source][1] }
})));
