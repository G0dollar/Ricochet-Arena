class Projectile {
  static shootProjectile(warrior, projectiles, weapon = {}) {
    if (warrior.projectileCooldownRemaining > 0) return;

    const projectile = new Projectile(
      weapon.projectileRadius ?? 5,
      weapon.projectileSpeed ?? 500,
      weapon.projectileLifetime ?? 2,
      weapon.damage ?? 10,
      weapon.knockback ?? 180,
      warrior.team,
    );
    const direction = warrior.facing.normalize();
    projectile.position = warrior.position.add(
      direction.scale(warrior.radius + projectile.radius),
    );
    projectile.velocity = direction.scale(projectile.speed);
    projectiles.push(projectile);
    warrior.projectileCooldownRemaining =
      weapon.cooldown ?? warrior.projectileCooldown;
    return true;
  }

  constructor(
    radius,
    speed,
    lifetime,
    damage = 10,
    knockback = 180,
    shooterTeam = null,
  ) {
    this.position = new Vec2();
    this.velocity = new Vec2();
    this.radius = radius;
    this.speed = speed;
    this.damage = damage;
    this.knockback = knockback;
    this.shooterTeam = shooterTeam;
    this.active = true;
    this.lifetime = lifetime;
    this.age = 0;
  }

  checkWarriorCollision(warrior) {
    if (
      !this.active ||
      warrior.health <= 0 ||
      (this.shooterTeam !== null && warrior.team === this.shooterTeam)
    ) {
      return false;
    }

    const difference = warrior.position.subtract(this.position);
    const combinedRadius = warrior.radius + this.radius;
    if (difference.lengthSquared() > combinedRadius * combinedRadius) {
      return false;
    }

    warrior.health = Math.max(0, warrior.health - this.damage);
    warrior.applyKnockback(this.velocity.normalize(), this.knockback);
    this.active = false;
    return true;
  }

  draw(ctx, color) {
    if (!this.active) return;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  update(deltaTime) {
    if (!this.active) return;

    this.position = this.position.add(this.velocity.scale(deltaTime));
    this.age += deltaTime;

    if (this.age >= this.lifetime) {
      this.active = false;
    }
  }
}
