# Stage CI/CD Pipeline

This repository now includes a GitHub Actions workflow (`.github/workflows/stage-deploy.yml`) that builds and deploys the project whenever code is pushed to the `stage` branch or when the workflow is triggered manually.

## Branching model

1. Create the shared `stage` branch in your Git provider:
   ```bash
   git checkout -b stage
   git push origin stage
   ```
2. Open pull requests into `stage` for integration testing.
3. Merge from `stage` to `main` (or `prod`) when you are ready to promote.

## Required GitHub secrets

Store the following secrets in the repository settings (`Settings → Secrets and variables → Actions`). These map to the Hostinger FTP deployment:

| Secret | Description |
| --- | --- |
| `HOSTINGER_FTP_SERVER` | FTP hostname (e.g., `ftp.yourdomain.com`). |
| `HOSTINGER_FTP_USERNAME` | FTP username. |
| `HOSTINGER_FTP_PASSWORD` | FTP password. |
| `HOSTINGER_TARGET_DIR` | Optional path on the remote host (e.g., `/domains/example.com/public_html`). |

> **Important:** Never commit credentials to the repo. Use secrets only.

## Workflow overview

1. **Build/Test job**
   - Checks out the code and installs root dependencies.
   - Installs dependencies for `services/appointment-service` and executes any available tests (`npm test --if-present`).
   - Installs and builds the frontend (`frontend/dist`).
   - Publishes the `frontend/dist` folder as a build artifact.

2. **Deploy job**
   - Downloads the artifact produced in the build job.
   - Uses `SamKirkland/FTP-Deploy-Action` to sync the `dist` artifact to the Hostinger FTP target.
   - Runs only after the build/test job succeeds.

## Customization

- Adjust `node-version` or add more services/tests as needed.
- If you deploy additional artifacts (backend services, Docker images, etc.), add extra steps or jobs to the workflow.
- You can override the default timeout or directories by defining environment variables / repository secrets.

## Manual trigger

From the GitHub Actions tab you can manually run the workflow (`workflow_dispatch`) and optionally select a commit on the `stage` branch.

## Troubleshooting

- Inspect the `Actions` tab logs to diagnose failed builds or deployments.
- Ensure the Hostinger FTP account has permission to write to the specified directory.
- If your Hostinger plan requires SFTP, swap the FTP action with an SFTP-compatible deployment step (e.g., `wlixcc/SFTP-Deploy-Action`).
