$file = "c:\Myproject\geo_medmain\frontend\src\i18n.js"
$content = [System.IO.File]::ReadAllText($file, [System.Text.UTF8Encoding]::new($false))

$enNewKeys = @"

      'records.subtitle': 'View and print prescriptions, medications, and visit details.',
      'records.filter.patientId': 'Patient ID (optional)',
      'records.filter.patientIdPh': 'Enter patient ID',
      'records.filter.patientNamePh': 'Type a name',
      'records.loadBtn': 'Load records',
      'records.csv': 'Download CSV',
      'records.print': 'Print / PDF',

      // -- Chatbot -------------------------------------------------------
      'chatbot.title': 'Healthcare Assistant',
      'chatbot.subtitle': 'Powered by AI - Ask about online doctors',
      'chatbot.placeholder': 'Ask about available doctors, appointments...',
      'chatbot.tooltip': 'Chat with AI assistant',
      'chatbot.quick.online': 'Who is online?',
      'chatbot.quick.book': 'Book video consult',
      'chatbot.quick.appts': 'My appointments',
      'chatbot.error': "Sorry, I couldn't connect to the assistant. Please try again.",
      'chatbot.loginRequired': 'Please log in to view your appointments.',
"@

$hiNewKeys = @"

      'records.subtitle': 'prescription, dawaayen aur visit vivaran dekhen.',
      'records.filter.patientId': 'Marij ID (vaikalpik)',
      'records.filter.patientIdPh': 'Marij ID darj karen',
      'records.filter.patientNamePh': 'Naam type karen',
      'records.loadBtn': 'Record load karen',
      'records.csv': 'CSV download karen',
      'records.print': 'Print / PDF',

      // -- Chatbot -------------------------------------------------------
      'chatbot.title': 'Swasthya Sahayak',
      'chatbot.subtitle': 'AI dwara - Online Doctor ke baare mein puchhen',
      'chatbot.placeholder': 'Uplabdh Doctor, Appointment ke baare mein puchhen...',
      'chatbot.tooltip': 'AI Sahayak se chat karen',
      'chatbot.quick.online': 'Kaun online hai?',
      'chatbot.quick.book': 'Video paramarsh book karen',
      'chatbot.quick.appts': 'Meri Appointment',
      'chatbot.error': 'Kshama karen, sahayak se jud nahi saka. Punah prayas karen.',
      'chatbot.loginRequired': 'Appointment dekhne ke liye login karen.',
"@

# Insert EN keys after en noRecords anchor
$enAnchor = "'records.noRecords': 'No records found.',"
$enIdx = $content.IndexOf($enAnchor)
if ($enIdx -ge 0) {
    $end = $enIdx + $enAnchor.Length
    $content = $content.Substring(0, $end) + $enNewKeys + $content.Substring($end)
    Write-Host "EN keys inserted at index $enIdx"
} else {
    Write-Host "ERROR: EN anchor not found"
    exit 1
}

# Find HI anchor (search after EN section)
$hiAnchor = "'records.noRecords': '"
$hiSearchStart = $enIdx + $enAnchor.Length + $enNewKeys.Length + 1000
$hiIdx = $content.IndexOf($hiAnchor, $hiSearchStart)
if ($hiIdx -ge 0) {
    # Find end of the hi noRecords line
    $hiLineEnd = $content.IndexOf(",", $hiIdx + $hiAnchor.Length)
    if ($hiLineEnd -ge 0) {
        $end = $hiLineEnd + 1  # include the comma
        $content = $content.Substring(0, $end) + $hiNewKeys + $content.Substring($end)
        Write-Host "HI keys inserted at index $hiIdx"
    }
} else {
    Write-Host "ERROR: HI anchor not found"
    exit 1
}

[System.IO.File]::WriteAllText($file, $content, [System.Text.UTF8Encoding]::new($false))
Write-Host "Done. File length: $($content.Length)"
