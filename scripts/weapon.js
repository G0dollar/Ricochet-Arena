class Weapon {
  constructor(type, { damage, cooldown, knockback }) {
    this.type = type;
    this.damage = damage;
    this.cooldown = cooldown;
    this.knockback = knockback;
  }

  static create(type) {
    switch (type) {
      case "sword":
        return new Sword();
      case "bow":
        return new Bow();
      case "gun":
        return new Gun();
      default:
        throw new Error(`Unknown weapon type: ${type}`);
    }
  }

  attack(warrior, target, projectiles) {
    if (warrior.projectileCooldownRemaining > 0) return false;

    if (this.type === "sword") {
      if (!target || target.health <= 0) return false;

      const directionToTarget = target.position.subtract(warrior.position);
      const attackRange = warrior.radius + target.radius + this.range;
      if (
        directionToTarget.lengthSquared() > attackRange * attackRange ||
        directionToTarget.normalize().dot(warrior.facing.normalize()) < 0.3
      ) {
        return false;
      }

      target.health = Math.max(0, target.health - this.damage);
      target.applyKnockback(warrior.facing, this.knockback);
      warrior.projectileCooldownRemaining = this.cooldown;
      return true;
    }

    return Projectile.shootProjectile(warrior, projectiles, this);
  }
}

class Sword extends Weapon {
  constructor() {
    super("sword", { damage: 25, cooldown: 0.6, knockback: 240 });
    this.range = 18;
  }
}

class Bow extends Weapon {
  constructor() {
    super("bow", { damage: 20, cooldown: 0.7, knockback: 170 });
    this.projectileRadius = 4;
    this.projectileSpeed = 350;
    this.projectileLifetime = 2.5;
  }
}

class Gun extends Weapon {
  constructor() {
    super("gun", { damage: 8, cooldown: 0.18, knockback: 100 });
    this.projectileRadius = 3;
    this.projectileSpeed = 700;
    this.projectileLifetime = 1.5;
  }
}
