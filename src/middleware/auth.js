module.exports = (req, res, next) => {
  const publicPaths = ['/login.html', '/signup.html', '/api/auth/login', '/api/auth/signup'];
  
  if (publicPaths.includes(req.path) || req.path.startsWith('/css') || req.path.startsWith('/js')) {
    return next(); // allow public assets
  }

  if (!req.session || !req.session.userId) {
    // API requests get 401, page requests get redirected
    if (req.path.startsWith('/api')) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    return res.redirect('/login.html');
  }

  next();
};