import { Chrome, Globe, Key, FileSpreadsheet, Shield } from 'lucide-react';

export const IMPORT_SOURCES = [
    {
        category: "Browser",
        items: [
            { id: 'chrome', name: 'Google Chrome', icon: Chrome },
            { id: 'firefox', name: 'Mozilla Firefox', icon: Globe },
            { id: 'edge', name: 'Microsoft Edge', icon: Globe },
            { id: 'brave', name: 'Brave', icon: Globe },
        ]
    },
    {
        category: "Password Manager",
        items: [
            { id: 'lastpass', name: 'LastPass', icon: Key },
            { id: '1password', name: '1Password', icon: Shield },
            { id: 'bitwarden', name: 'BitWarden', icon: Shield },
            { id: 'dashlane', name: 'Dashlane', icon: Shield },
        ]
    },
    {
        category: "Other",
        items: [
            { id: 'csv', name: 'Generic CSV', icon: FileSpreadsheet },
        ]
    }
];

export const INSTRUCTIONS = {
    chrome: [
        "Open Google Chrome and go to Settings.",
        "Select Autofill and Passwords > Google Password Manager.",
        "Click Settings in the sidebar.",
        "Click 'Export passwords' and download the CSV file.",
        "Drag and drop that CSV file below."
    ],
    default: [
        "Export your data as a CSV file from your source application.",
        "Ensure the CSV has headers like 'url', 'username', 'password'.",
        "Drag and drop or select the file below to begin import."
    ]
};
