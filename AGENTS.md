# My Alias — Mandatory Post-Change Procedure

After every code change in this repository, always execute the following procedure before concluding the task:

1. **Test and build**
   - On Windows PowerShell, use `npm.cmd` (not `npm`, since `npm.ps1` is blocked by execution policy).
   - Run `npm.cmd run test` and `npm.cmd run build`.
   - Confirm both exit with code `0` before proceeding.

2. **Stage only intended files**
   - Run `git status -sb` and stage only the project files modified/created for the task.
   - Never stage untracked `assets/` unless the user explicitly asks to commit them.

3. **Commit and push**
   - Commit with the repository author identity:
     ```bash
     git -c user.name="My Alias Setup" -c user.email="setup@my-alias.local" commit -m "<conventional-message>"
     ```
   - Push to GitHub:
     ```bash
     git push origin main
     ```

4. **Deploy Cloudflare Worker when backend/shared changes**
   - If any file under `apps/worker/` or `packages/shared/` changed, run:
     ```bash
     npm.cmd run deploy:worker
     ```

5. **Verify Vercel production deployment**
   - Pushing to `main` triggers the automatic Vercel production build for `https://web-phi-nine-yxb3phvayx.vercel.app/` (`projectId: "prj_QgwF0lEiR7yt9gWOr0LeBQuteyTA"`, `teamId: "team_AdsLeCqKpPZn8ZFeJ6QSFrTJ"`).
   - Poll with `vercel-plugin_vercel` `list_deployments` (using a scheduled timer rather than shell sleep if still `BUILDING`) until the deployment for the new commit SHA reaches state `READY`.
   - Report the commit SHA, Worker deploy status (if applicable), and Vercel deployment ID/status in the final response.
