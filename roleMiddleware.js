function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    // req.user.authMiddleware'den geliyor, önce kontrol et
    if (!req.user) return res.status(401).json({ message: 'Yetkilendirme yapılmamış.' });

    // Kullanıcının rolü izin verilen rollerde mi?
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
    }

    // Yetki uygunsa devam et
    next();
  };
}

module.exports = authorizeRoles;
