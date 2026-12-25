class Warrior {
  constructor(health, speed, radius, team) {
    this.health = health;
    this.maxHealth = health;
    this.speed = speed;
    this.radius = radius;
    this.team = team;
    this.position = new Vec2();
    this.velocity = new Vec2();
    this.knockbackVelocity = new Vec2();
    this.facing = new Vec2();
    this.projectileCooldown = 0.25;
    this.projectileCooldownRemaining = 0;
    this.weapon = null;
  }

  updateProjectileCooldown(deltaTime) {
    this.projectileCooldownRemaining = Math.max(
      0,
      this.projectileCooldownRemaining - deltaTime,
    );
  }

  draw(ctx, color) {
    if (this.health <= 0) return;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI);
    ctx.fill();

    const facing = this.facing.normalize();
    const arrowLength = this.radius + 12;
    const arrowHeadLength = 6;
    const arrowHeadWidth = 4;
    const endX = this.position.x + facing.x * arrowLength;
    const endY = this.position.y + facing.y * arrowLength;
    const headBaseX = endX - facing.x * arrowHeadLength;
    const headBaseY = endY - facing.y * arrowHeadLength;
    const perpendicularX = -facing.y * arrowHeadWidth;
    const perpendicularY = facing.x * arrowHeadWidth;

    ctx.strokeStyle = "red";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.position.x, this.position.y);
    ctx.lineTo(endX, endY);
    ctx.moveTo(
      headBaseX + perpendicularX,
      headBaseY + perpendicularY,
    );
    ctx.lineTo(endX, endY);
    ctx.lineTo(
      headBaseX - perpendicularX,
      headBaseY - perpendicularY,
    );
    ctx.stroke();
  }

  handleMovement(keys, vectorMap, deltaTime) {
    let direction = new Vec2();

    for (const [key, vector] of vectorMap) {
      if (keys[key]) {
        direction = direction.add(vector);
      }
    }
    direction = direction.normalize();

    this.velocity = direction.scale(this.speed);
    this.position = this.position.add(
      this.velocity.add(this.knockbackVelocity).scale(deltaTime),
    );
    this.updateKnockback(deltaTime);
  }

  applyKnockback(direction, strength) {
    this.knockbackVelocity = this.knockbackVelocity.add(
      direction.scale(strength),
    );
  }

  updateKnockback(deltaTime) {
    this.knockbackVelocity = this.knockbackVelocity.scale(
      Math.exp(-5 * deltaTime),
    );
  }

  resolveCollision(other) {
    const difference = other.position.subtract(this.position);
    const minimumDistance = this.radius + other.radius;
    const distanceSquared = difference.lengthSquared();

    if (distanceSquared >= minimumDistance * minimumDistance) return false;

    let normal;
    if (distanceSquared === 0) {
      normal = this.velocity.subtract(other.velocity).normalize();
      if (normal.lengthSquared() === 0) {
        normal = new Vec2(1, 0);
      }
    } else {
      normal = difference.normalize();
    }

    const distance = Math.sqrt(distanceSquared);
    const correction = normal.scale((minimumDistance - distance) / 2);
    this.position = this.position.subtract(correction);
    other.position = other.position.add(correction);

    const relativeVelocity = other.velocity.subtract(this.velocity);
    const velocityAlongNormal = relativeVelocity.dot(normal);
    if (velocityAlongNormal < 0) {
      const impulse = -velocityAlongNormal;
      this.velocity = this.velocity.subtract(normal.scale(impulse));
      other.velocity = other.velocity.add(normal.scale(impulse));
    }

    return true;
  }
}
