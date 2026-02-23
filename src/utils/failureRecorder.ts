import fs from 'fs';

export interface FailureData {
    testName: string;
    browser: string;
    errorMessage: string;
    url: string;
    timestamp: string;
}

export function recordFailure(data: FailureData) {
    const dirPath = 'reports';
    const filePath = `${dirPath}/raw-failures.json`;

    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }

    const entry = JSON.stringify(data) + '\n';

    fs.appendFileSync(filePath, entry);
}