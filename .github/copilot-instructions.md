# Copilot Instructions

## Project Structure
- **frontend/**: ReactJS application.
- **backend/**: Laravel application.

## Rules for Copilot
1. **Do NOT make changes that could break other components**.
2. **Issue Fixing:**
   - When an issue is reported, search thoroughly across all files in both frontend and backend that could potentially relate to the problem.
   - Apply fixes efficiently.
   - Ensure that no other components are broken during the fix.
   - Check all the routes in the api.php file and make sure the route exists, else create it and make sure it works
   - make sure everything is secured and the api's arent publicly available
   - make the stuff u create in frontend as clean and visually appealing and professional as possible maintaining clean structure working for both desktop and mobile view android and IOS
3. **Dependencies:**
   - Do NOT import new online packages that could break the app.
4. **Code Management:**
   - Consider all existing files.
   - Avoid duplicating code or creating redundancy.
   - Keep code clean and maintainable.

## Summary
Copilot should act cautiously, fixing issues without introducing new problems, respecting the current structure, and avoiding unnecessary packages or duplicate code.
