import { execSync } from 'child_process';
import packagejson from '../package.json' with { type: 'json' };

const version = packagejson.version;
const IMAGE_NAME = 'adamk33n3r/property-tax-app';

try {
    // 1. Check for uncommitted changes
    const status = execSync('git status --porcelain').toString().trim();
    if (status) {
        console.error('❌ Error: Git working directory is not clean. Commit changes first.');
        process.exit(1);
    }

    console.log(`✅ Git is clean. Building version ${version}...`);

    // 2. Build the image with both tags
    execSync(`docker build -t ${IMAGE_NAME}:latest -t ${IMAGE_NAME}:${version} .`, { stdio: 'inherit' });

    // 3. Push both tags
    console.log('🚀 Pushing images...');
    execSync(`docker push ${IMAGE_NAME}:${version}`, { stdio: 'inherit' });
    execSync(`docker push ${IMAGE_NAME}:latest`, { stdio: 'inherit' });
    
    console.log('✅ Deploy complete.');
} catch (error) {
    console.error('❌ Failed to deploy.');
    process.exit(1);
}
