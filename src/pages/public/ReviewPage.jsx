import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addReview, getHotelSettings } from '../../store/reviewsStore';
import styles from './ReviewPage.module.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_SERVICES = [
  { id: 'roomStay',    label: 'Product Purchase',          icon: 'shopping_bag' },
  { id: 'conference',  label: 'Consultation',              icon: 'psychology' },
  { id: 'poolOrGym',   label: 'Subscription / Membership', icon: 'card_membership' },
  { id: 'spa',         label: 'Customer Support',          icon: 'support_agent' },
  { id: 'events',      label: 'On-site Service',           icon: 'engineering' },
  { id: 'other',       label: 'Other',                     icon: 'more_horiz' },
];

const QUESTIONS = [
  { id: 'q1', text: 'How satisfied are you with our service overall?', type: 'rating' },
  { id: 'q2', text: 'How satisfied are you with the product or service you received?', type: 'rating' },
  { id: 'q3', text: 'How would you rate the value for money of our product or service?', type: 'rating' },
  { id: 'q4', text: 'Was our service delivered on time?', type: 'choice', options: ['Yes', 'No', 'Partially'] },
  { id: 'q5', text: 'How would you rate our staff attitude and professionalism?', type: 'rating' },
  { id: 'q6', text: 'Did you feel respected and valued as a customer?', type: 'choice', options: ['Yes', 'No', 'Somewhat'] },
  { id: 'q7', text: 'Was there anything you were not satisfied with?', type: 'text' },
  { id: 'q8', text: 'Would you use our service again?', type: 'choice', options: ['Yes', 'No', 'Maybe'] },
  { id: 'q9', text: 'Can you recommend us to others?', type: 'choice', options: ['Yes', 'No', 'Maybe'] },
  { id: 'q10', text: 'What can we improve to serve you better?', type: 'text' }
];

const RATING_OPTIONS = [
  { value: 1, label: 'Very Dissatisfied', icon: 'sentiment_very_dissatisfied' },
  { value: 2, label: 'Dissatisfied',      icon: 'sentiment_dissatisfied' },
  { value: 3, label: 'Neutral',           icon: 'sentiment_neutral' },
  { value: 4, label: 'Satisfied',         icon: 'sentiment_satisfied' },
  { value: 5, label: 'Very Satisfied',    icon: 'sentiment_very_satisfied' },
];

function generateRefNumber() {
  const digits = '0123456789';
  const rand = (len) =>
    Array.from({ length: len }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
  return `ELT-2026-${rand(5)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

function ReviewPage() {
  const navigate = useNavigate();
  const settings = useMemo(() => getHotelSettings(), []);

  // Active services (filtered by business settings)
  const SERVICES = useMemo(() => {
    return ALL_SERVICES.filter((s) => settings.services[s.id]);
  }, [settings]);

  // Form state
  const [step, setStep] = useState(0);
  const [selectedServices, setSelectedServices] = useState([]);
  const [mainRatings, setMainRatings] = useState({});
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [showValidationError, setShowValidationError] = useState(false);
  const [otherServices, setOtherServices] = useState('');
  const [spamError, setSpamError] = useState(null);

  useEffect(() => {
    const lastSubmission = localStorage.getItem('last_review_submission');
    if (lastSubmission) {
      const elapsed = Date.now() - parseInt(lastSubmission);
      const remaining = 5 * 60 * 1000 - elapsed;
      if (remaining > 0) {
        setSpamError(Math.ceil(remaining / 1000 / 60));
      }
    }
  }, []);

  const [refNumber] = useState(generateRefNumber);

  // ─── Dynamic step list ─────────────────────────────────────────────────────
  const dynamicSteps = useMemo(() => {
    const steps = [];
    steps.push({ type: 'welcome' });
    steps.push({ type: 'serviceSelection' });
    QUESTIONS.forEach((q, idx) => steps.push({ type: 'mainQ', data: q, index: idx + 1 }));

    steps.push({ type: 'contact' });
    steps.push({ type: 'summary' });
    return steps;
  }, [selectedServices]);

  const currentStepData = dynamicSteps[step];
  const TOTAL_STEPS = dynamicSteps.length - 1;
  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  // ─── Navigation ────────────────────────────────────────────────────────────
  const handleNext = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  const handleContinue = () => {
    if (selectedServices.length === 0) {
      setShowValidationError(true);
    } else {
      setShowValidationError(false);
      handleNext();
    }
  };

  // ─── Rating handlers ────────────────────────────────────────────────────────
  const toggleService = (label) =>
    setSelectedServices((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );

  const handleMainRating = (id, val) =>
    setMainRatings((prev) => ({ ...prev, [id]: val }));

  const handleSubmit = async () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');

    const processedServices = selectedServices.includes('Other')
      ? [
          ...selectedServices.filter(s => s !== 'Other'),
          ...otherServices.split(',').map(s => s.trim()).filter(Boolean)
        ]
      : selectedServices;

    const reviewData = {
      hotelId:         settings.hotelId,
      branchId:        settings.branches[0]?.id || 'b1', // Default to first branch if not specified
      id:              refNumber,
      rawDate:         now.getTime(),
      date:            `${now.toLocaleString('default', { weekday: 'long' })}, ${pad(now.getDate())} ${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()} at ${pad(now.getHours())}:${pad(now.getMinutes())}`,
      shortDate:       `${pad(now.getDate())} ${now.toLocaleString('default', { month: 'short' })} ${now.getFullYear()}, ${pad(now.getHours())}:${pad(now.getMinutes())}`,
      rating:          mainRatings['q1'] || 0,
      status:          'unread',
      isAnonymous,
      servicesSelected: processedServices,
      text:            mainRatings['q7'] || mainRatings['q10'] || 'No additional comments.',
      author:          isAnonymous ? null : { ...contact },
      questions:       QUESTIONS.map((q) => ({ id: q.id, label: `Q${q.id.replace('q','')}`, text: q.text, value: mainRatings[q.id] })),
      notes:           '',
      rawResolvedDate: null,
      resolvedDateStr: null,
    };

    // ─── Real Data Capture (Formspree) ───
    // Using a public endpoint placeholder. Replace with your actual Formspree ID.
    const FORMSPREE_ID = "mzzbgerl"; // Example ID
    try {
      await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: `New Review from EliTech CreaTives - ${refNumber}`,
          ...reviewData,
          questions: reviewData.questions.map(q => `${q.text}: ${q.value}`).join('\n'),
          author: isAnonymous ? 'Anonymous' : `${contact.name} (${contact.email}, ${contact.phone})`
        })
      });
    } catch (err) {
      console.error("Formspree error:", err);
    }

    addReview(reviewData);
    localStorage.setItem('last_review_submission', Date.now().toString());
    navigate('/thank-you', { state: { ref: refNumber, name: isAnonymous ? null : contact.name }, replace: true });
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>
      {spamError && (
        <div className={styles.landingContainer} style={{ textAlign: 'center' }}>
          <span className="material-icons-round" style={{ fontSize: 64, color: 'var(--color-primary)', marginBottom: 24 }}>timer</span>
          <h2 className={styles.mainTitle}>Recently Submitted</h2>
          <p className={styles.subtitle}>You have already submitted a review recently.</p>
          <p className={styles.description}>
            To prevent spam, we only allow one submission every 5 minutes. 
            Please come back in about <strong>{spamError} minute{spamError > 1 ? 's' : ''}</strong>.
          </p>
          <div className={styles.divider} />
          <p className={styles.footerNote}>Thank you for your patience.</p>
        </div>
      )}

      {!spamError && (
        <>
      {/* ── Top Progress Bar ── */}
      {step > 0 && step <= TOTAL_STEPS && (
        <div className={styles.topProgressWrap}>
          <div className={styles.topProgressText}>
            <span>
              {currentStepData.type === 'serviceSelection' && 'Experience'}
              {currentStepData.type === 'mainQ'            && `General Survey ${currentStepData.index}/10`}
              {currentStepData.type === 'comment'          && 'Final Feedback'}
              {currentStepData.type === 'contact'          && 'Contact Info'}
              {currentStepData.type === 'summary'          && 'Review'}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      )}

      {/* ── Step 0: Welcome ── */}
      {currentStepData.type === 'welcome' && (
        <div className={styles.landingContainer}>
          <div className={styles.brandGroup}>
            <h1 className={styles.mainLogo}>Revanta</h1>
            <div className={styles.officeBadge}>
              <span className="material-icons-round">business</span>
              <span>{settings.name}</span>
            </div>
          </div>

          <div className={styles.contentGroup}>
            <h2 className={styles.mainTitle}>Share Your Experience</h2>
            <p className={styles.subtitle}>Your feedback helps us serve you better.</p>
            <p className={styles.description}>
              Help us improve our service by sharing your thoughts about your recent experience.
            </p>
          </div>

          <button className={styles.startBtn} onClick={handleNext}>
            Start Review
          </button>

          <div className={styles.estimateTime}>
            <span className="material-icons-outlined">schedule</span>
            <div className={styles.timeBadge}>Takes about 2 minutes</div>
          </div>

          <div className={styles.divider} />

          <div className={styles.footer}>
            <p className={styles.footerNote}>Reference: {refNumber}</p>
          </div>
        </div>
      )}

      {/* ── Step 1: Service Selection ── */}
      {currentStepData.type === 'serviceSelection' && (
        <div className={styles.stepContainer}>
          {step > 1 && (
            <button className={styles.backBtn} onClick={handleBack}>
              <span className="material-icons-round">arrow_back</span>
              <span>Back</span>
            </button>
          )}

          <div className={styles.stepContent}>
            <h2 className={styles.serviceHeading}>Which services did you make use of?</h2>
            <p className={styles.serviceSubtext}>Select all that apply.</p>

            <div className={styles.serviceGrid}>
              {SERVICES.map((s) => {
                const isActive = selectedServices.includes(s.label);
                return (
                  <div
                    key={s.id}
                    className={`${styles.serviceCard} ${isActive ? styles.serviceCardActive : ''}`}
                    onClick={() => {
                      toggleService(s.label);
                      if (showValidationError) setShowValidationError(false);
                    }}
                  >
                    {isActive && (
                      <span className={`material-icons-round ${styles.checkIconSmall}`}>
                        check_circle
                      </span>
                    )}
                    <span className="material-icons-round">{s.icon}</span>
                    <span className={styles.serviceLabel}>{s.label}</span>
                  </div>
                );
              })}
            </div>

            {selectedServices.includes('Other') && (
              <div className={styles.textareaWrapper} style={{ marginTop: '24px' }}>
                <label className={styles.inputLabel} style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)', display: 'block', marginBottom: '8px' }}>SPECIFY OTHER SERVICES</label>
                <p className={styles.serviceSubtext} style={{ marginBottom: '8px' }}>Please list the services, separated by commas (,).</p>
                <textarea
                  className={styles.feedbackTextarea}
                  placeholder="e.g. Brand Identity, Content Strategy, Market Research"
                  value={otherServices}
                  onChange={(e) => setOtherServices(e.target.value)}
                  style={{ minHeight: '80px' }}
                />
              </div>
            )}

            {showValidationError && (
              <p className={styles.validationText}>Please select at least one option to continue.</p>
            )}
          </div>

          <div className={styles.actionFixed}>
            <button
              className={`${styles.continueBtn} ${selectedServices.length > 0 ? styles.continueBtnActive : ''}`}
              onClick={handleContinue}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* ── Main Rating Questions ── */}
      {currentStepData.type === 'mainQ' && (
        <div className={styles.stepContainer}>
          {step > 1 && (
            <button className={styles.backBtn} onClick={handleBack}>
              <span className="material-icons-round">arrow_back</span>
              <span>Back</span>
            </button>
          )}

          <div className={styles.stepContent}>
            <div className={styles.qIndexBadge}>
              Question {currentStepData.index} of 10
            </div>
            <h2 className={styles.stepHeading}>{currentStepData.data.text}</h2>

            {currentStepData.data.type === 'rating' && (
              <div className={styles.optionsList}>
                {RATING_OPTIONS.map((opt) => {
                  const currentVal = mainRatings[currentStepData.data.id];
                  const isActive = currentVal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      className={`${styles.ratingOptionCard} ${isActive ? styles.ratingOptionActive : ''}`}
                      data-rating={opt.value}
                      onClick={() => handleMainRating(currentStepData.data.id, opt.value)}
                    >
                      <span className="material-icons-round">{opt.icon}</span>
                      <span className={styles.ratingNumber}>{opt.value}</span>
                      <span className={styles.ratingLabel}>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentStepData.data.type === 'choice' && (
              <div className={styles.optionsList}>
                {currentStepData.data.options.map((opt) => {
                  const currentVal = mainRatings[currentStepData.data.id];
                  const isActive = currentVal === opt;
                  return (
                    <button
                      key={opt}
                      className={`${styles.ratingOptionCard} ${isActive ? styles.ratingOptionActive : ''}`}
                      onClick={() => handleMainRating(currentStepData.data.id, opt)}
                    >
                      <span className={styles.ratingLabel} style={{ marginLeft: '12px' }}>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentStepData.data.type === 'text' && (
              <div className={styles.textareaWrapper}>
                <textarea
                  className={styles.feedbackTextarea}
                  placeholder="Type your answer here..."
                  value={mainRatings[currentStepData.data.id] || ''}
                  onChange={(e) => handleMainRating(currentStepData.data.id, e.target.value.slice(0, 600))}
                />
              </div>
            )}
          </div>

          <div className={styles.actionFixed}>
            {(() => {
              const val = mainRatings[currentStepData.data.id];
              const hasSelected = currentStepData.data.type === 'text' ? true : (val !== undefined && val !== '');
              return (
                <button
                  className={`${styles.continueBtn} ${hasSelected ? styles.continueBtnActive : ''}`}
                  onClick={() => { if (hasSelected) handleNext(); }}
                >
                  {currentStepData.data.type === 'text' && !val ? 'Skip' : 'Continue'}
                </button>
              );
            })()}
          </div>
        </div>
      )}



      {/* ── Contact Info Step ── */}
      {currentStepData.type === 'contact' && (
        <div className={styles.stepContainer}>
          {step > 1 && (
            <button className={styles.backBtn} onClick={handleBack}>
              <span className="material-icons-round">arrow_back</span>
              <span>Back</span>
            </button>
          )}

          <div className={styles.stepContent}>
            <h2 className={styles.stepHeading}>Would you like us to follow up?</h2>

            <div
              className={`${styles.toggleCard} ${!isAnonymous ? styles.toggleCardActive : ''}`}
              onClick={() => setIsAnonymous((v) => !v)}
            >
              <div className={`${styles.toggleSwitch} ${!isAnonymous ? styles.toggleSwitchActive : ''}`}>
                <div className={styles.toggleKnob} />
              </div>
              <span className={styles.toggleLabel}>
                {isAnonymous ? 'Stay Anonymous' : 'I am willing to be contacted'}
              </span>
            </div>

            {!isAnonymous && (
              <div className={styles.contactForm}>
                {[
                  { key: 'name',  label: 'Name',  type: 'text' },
                  { key: 'phone', label: 'Phone', type: 'tel' },
                  { key: 'email', label: 'Email', type: 'email' },
                ].map(({ key, label, type }) => (
                  <div key={key} className={styles.inputGroup}>
                    <label className={styles.inputLabel}>{label}</label>
                    <input
                      type={type}
                      className={styles.contactInput}
                      value={contact[key]}
                      onChange={(e) => setContact((prev) => ({ ...prev, [key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.actionFixed}>
            <button
              className={`${styles.continueBtn} ${isAnonymous || (contact.name && contact.phone) ? styles.continueBtnActive : ''}`}
              onClick={() => {
                if (isAnonymous || (contact.name && contact.phone)) handleNext();
              }}
            >
              Review Submission
            </button>
          </div>
        </div>
      )}

      {/* ── Summary & Submit ── */}
      {currentStepData.type === 'summary' && (
        <div className={styles.stepContainer}>
          {step > 1 && (
            <button className={styles.backBtn} onClick={handleBack}>
              <span className="material-icons-round">arrow_back</span>
              <span>Back</span>
            </button>
          )}

          <div className={styles.stepContent}>
            <h2 className={styles.stepHeading}>Review your feedback</h2>

            <div className={styles.summaryCard}>
              {/* Services Used */}
              <div className={styles.summarySection}>
                <label>SERVICES USED</label>
                <div className={styles.pillsRow}>
                  {selectedServices.map((s) => (
                    <span key={s} className={styles.pill}>{s}</span>
                  ))}
                </div>
              </div>

              {/* General Ratings */}
              <div className={styles.summarySection}>
                <label>RESPONSES</label>
                <div className={styles.summaryRatingsList}>
                  {QUESTIONS.map((q, idx) => {
                    const ans = mainRatings[q.id];
                    return (
                    <div key={q.id} className={styles.summaryRatingRow} style={{flexDirection: 'column', alignItems: 'flex-start', gap: '4px', marginBottom: '12px'}}>
                      <span className={styles.qLabel} style={{ fontWeight: 600 }}>Q{idx + 1}. {q.text}</span>
                      {q.type === 'rating' ? (
                        <div className={styles.qScore} data-rating={ans}>
                          <span>{ans}/5</span>
                        </div>
                      ) : (
                        <span className={styles.summaryValue} style={{ color: 'var(--color-primary)' }}>{ans || 'No response'}</span>
                      )}
                    </div>
                  )})}
                </div>
              </div>

              {/* Reference Number */}
              <div className={styles.refBox}>
                <label>YOUR REFERENCE NUMBER</label>
                <div className={styles.refCodeLarge}>{refNumber}</div>
              </div>
            </div>
          </div>

          <div className={styles.actionFixed}>
            <button className={styles.submitBtn} onClick={handleSubmit}>
              <span className="material-icons-round">send</span>
              Submit Feedback
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

export default ReviewPage;
