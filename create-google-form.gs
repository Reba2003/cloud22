/**
 * Cloud code 22 — One-Click Google Form Generator (Google Apps Script)
 *
 * How to use:
 * 1. Go to https://script.new (signed into your Google account).
 * 2. Delete any placeholder code and paste this entire script.
 * 3. Click "Run" (authorize Google Forms access when prompted).
 * 4. Copy the "Shareable Form Link" printed in the Execution Log.
 * 5. Share that link back to embed or wire it directly into your Cloud code 22 website!
 */
function createCloudCode22Form() {
  var form = FormApp.create('Cloud code 22 — Website Project Brief');

  form.setTitle('Cloud code 22 — Start Your Website Project');
  form.setDescription(
    'Tell us about the website you want to build with Cloud code 22.\n\n' +
    'Pricing & Delivery Guide:\n' +
    '• E-Commerce Websites: R1,500 – R2,000\n' +
    '• Law Firms & All Other Service Entity Websites: Negotiable upon conversation\n' +
    '• Estimated Delivery: 1 Week\n\n' +
    'Every Cloud code 22 website is built with modern UI, smooth animations, and security-first engineering.'
  );

  // Automatically collects and validates the respondent's email address
  form.setCollectEmail(true);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(true);
  form.setConfirmationMessage(
    'Thank you for reaching out to Cloud code 22! We have received your project brief and will respond within 1 business day to discuss your website and next steps.'
  );

  // 1. Full Name
  form.addTextItem()
    .setTitle('Your Full Name')
    .setRequired(true);

  // 2. Phone / WhatsApp (Optional)
  form.addTextItem()
    .setTitle('WhatsApp or Phone Number (Optional)')
    .setHelpText('Include your number if you prefer a quick WhatsApp or phone conversation.')
    .setRequired(false);

  // 3. Service Needed
  form.addMultipleChoiceItem()
    .setTitle('Website Type / Service Needed')
    .setChoiceValues([
      'E-Commerce Storefront (R1,500 – R2,000)',
      'Law Firm Website (Negotiable upon conversation)',
      'Service Entity / Company Website (Negotiable upon conversation)',
      'Website Redesign & Security Hardening (Negotiable upon conversation)',
      'Other Website Type (Negotiable upon conversation)'
    ])
    .setRequired(true);

  // 4. Target Scale
  form.addMultipleChoiceItem()
    .setTitle('Target Scale')
    .setChoiceValues([
      'Launch (Starter Build)',
      'Growth (Custom Store or Company Site)',
      'Scale / Custom Platform'
    ])
    .setRequired(true);

  // 5. Optional Engineering & Security Modules
  form.addCheckboxItem()
    .setTitle('Optional Features & Security Modules')
    .setChoiceValues([
      'OWASP ASVS Security Hardening',
      'Online Payments & Inventory Sync',
      'Bespoke Motion & Animations',
      'Cloud Hosting & CI/CD Setup'
    ])
    .setRequired(false);

  // 6. Project Goals & Details
  form.addParagraphTextItem()
    .setTitle('Project Goals & Details')
    .setHelpText('Share what you are selling or building, number of pages/products, desired launch date, or any inspiration links.')
    .setRequired(true);

  // 7. Preferred Contact Method
  form.addMultipleChoiceItem()
    .setTitle('Preferred Way to Connect')
    .setChoiceValues([
      'Email',
      'WhatsApp',
      'Phone Call'
    ])
    .setRequired(true);

  var publishedUrl = form.getPublishedUrl();
  var editUrl = form.getEditUrl();

  Logger.log('===============================================');
  Logger.log('Cloud code 22 Google Form Created Successfully!');
  Logger.log('Shareable Link (for clients): ' + publishedUrl);
  Logger.log('Edit Link (for you): ' + editUrl);
  Logger.log('===============================================');
}
