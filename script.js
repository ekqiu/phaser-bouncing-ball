let WIDTH = 800;
let HEIGHT = 600;

const config = {
    type: Phaser.AUTO,
    width: WIDTH,
    height: HEIGHT,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

let ball;
let lives = 10;
let livesText;
let gameOver = false;
let colorTween; // For advanced feature
let gameOverText; // Add this at the top with other globals
let timerText;
let highScoreText;
let startTime;
let highScore = localStorage.getItem('phaser_high_score') || 0;

function preload() {
    this.load.image("ball", "assets/ball.png"); // watch out for case sensitivity
    this.load.image("star", "assets/star.png"); // Add a star image to your assets folder
    this.load.image("heart", "assets/heart.png");
    this.load.image("slow", "assets/slow.png");
    this.load.image("sus", "assets/sus.png"); // Person image for background
}

function create() {
    // Set black background for better contrast
    this.cameras.main.setBackgroundColor('#000000');

    // Animated twinkling stars background
    const bgStarCount = 40;
    // Create a small white square texture for stars (pixel style)
    const bgGraphics = this.make.graphics({x: 0, y: 0, add: false});
    bgGraphics.fillStyle(0xffffff, 1);
    bgGraphics.fillRect(0, 0, 6, 6);
    bgGraphics.generateTexture('bgStar', 6, 6);
    bgGraphics.destroy();
    this.bgStars = [];
    for (let i = 0; i < bgStarCount; i++) {
        let star = this.add.image(
            Phaser.Math.Between(0, WIDTH),
            Phaser.Math.Between(0, HEIGHT),
            'bgStar'
        ).setAlpha(Math.random() * 0.7 + 0.3);
        star.baseAlpha = star.alpha;
        star.twinkleSpeed = Phaser.Math.FloatBetween(0.002, 0.008);
        this.bgStars.push(star);
        star.setDepth(-10); // Ensure stars are behind everything
    }

    // Ensure world bounds collision is enabled
    this.physics.world.setBoundsCollision(true, true, true, true);

    // Create the ball as a physics sprite
    this.ball = this.physics.add.sprite(WIDTH / 2, HEIGHT / 2, "ball");
    this.ball.setCollideWorldBounds(true);
    this.ball.setBounce(1);
    this.ball.setVelocity(200, 150);
    this.ball.setScale(.5);
    this.ball.body.onWorldBounds = true;

    // Enable input on the ball
    this.ball.setInteractive();

    // Display lives on screen (only once, yellow with shadow)
    livesText = this.add.text(16, 16, 'Lives: ' + lives, {
        fontSize: '18px',
        fontFamily: "'Press Start 2P', monospace",
        fill: '#ffff00',
        stroke: '#000',
        strokeThickness: 4
    });
    livesText.setShadow(2, 2, "#000", 4, true, true);

    // Stopwatch timer at top right
    startTime = this.time.now;
    timerText = this.add.text(WIDTH - 32, 16, 'Time: 0.0s', {
        fontSize: '18px',
        fontFamily: "'Press Start 2P', monospace",
        fill: '#00ffff',
        stroke: '#000',
        strokeThickness: 4,
        align: 'right'
    });
    timerText.setShadow(2, 2, "#000", 4, true, true);
    timerText.setOrigin(1, 0);
    // High score display
    highScoreText = this.add.text(WIDTH - 32, 40, 'Best: ' + parseFloat(highScore).toFixed(1) + 's', {
        fontSize: '18px',
        fontFamily: "'Press Start 2P', monospace",
        fill: '#ffcc00',
        stroke: '#000',
        strokeThickness: 4,
        align: 'right'
    });
    highScoreText.setShadow(2, 2, "#000", 4, true, true);
    highScoreText.setOrigin(1, 0);

    // Add click event
    this.ball.on('pointerdown', () => {
        if (gameOver) return;
        this.ball.setScale(this.ball.scaleX * 0.9, this.ball.scaleY * 0.9);
        this.ball.body.velocity.x *= 1.1;
        this.ball.body.velocity.y *= 1.1;
        lives += 1;
        livesText.setText('Lives: ' + lives);
        if (colorTween) colorTween.stop();
        this.ball.setTint(0xff00ff);
        colorTween = this.tweens.add({
            targets: this.ball,
            duration: 200,
            repeat: 0,
            onComplete: () => this.ball.clearTint()
        });
    });

    // Listen for world bounds collision
    this.physics.world.on('worldbounds', (body) => {
        if (body.gameObject === this.ball && !gameOver) {
            lives -= 1;
            livesText.setText('Lives: ' + lives);
            this.cameras.main.shake(100, 0.01);
            if (lives <= 0) {
                gameOver = true;
                // Show centered, big, bold, red Game Over text
                gameOverText = this.add.text(WIDTH/2, HEIGHT/2, 'Game Over!', {
                    fontSize: '36px',
                    fontFamily: "'Press Start 2P', monospace",
                    fill: '#ff0000',
                    fontStyle: 'bold',
                    stroke: '#000',
                    strokeThickness: 8,
                    align: 'center'
                });
                gameOverText.setOrigin(0.5);
                // Add Try Again button below Game Over
                const tryAgainText = this.add.text(WIDTH/2, HEIGHT/2 + 60, 'Try Again', {
                    fontSize: '24px',
                    fontFamily: "'Press Start 2P', monospace",
                    fill: '#00ff00',
                    fontStyle: 'bold',
                    stroke: '#000',
                    strokeThickness: 6,
                    align: 'center',
                    backgroundColor: '#222'
                });
                tryAgainText.setOrigin(0.5);
                tryAgainText.setInteractive({ useHandCursor: true });
                tryAgainText.on('pointerdown', () => {
                    window.location.reload();
                });
                this.ball.disableBody(true, true);
                // Calculate and store high score
                let elapsed = (this.time.now - startTime) / 1000;
                if (elapsed > highScore) {
                    highScore = elapsed;
                    localStorage.setItem('phaser_high_score', highScore);
                    highScoreText.setText('Best: ' + highScore.toFixed(1) + 's');
                }
            }
        }
    });

    // Power-up star feature
    this.star = this.add.sprite(-100, -100, 'star').setScale(0.15).setVisible(false).setInteractive();
    let starTimer, hideStarTimer;

    // Heart power-up (now uses heart.png)
    this.heartPower = this.add.sprite(-100, -100, 'heart').setScale(0.1).setVisible(false).setInteractive();
    let heartTimer, hideHeartTimer;

    // Slow power-up (now uses slow.png)
    this.slowPower = this.add.sprite(-100, -100, 'slow').setScale(0.05).setVisible(false).setInteractive();
    let slowTimer, hideSlowTimer;

    // Add sus.png sprite for space gliding effect
    this.susSprite = this.add.sprite(WIDTH + 60, Phaser.Math.Between(60, HEIGHT - 60), 'sus');
    this.susSprite.setScale(0.18);
    this.susSprite.setAlpha(0.7);
    this.susSprite.setDepth(-5);
    this.susSprite.rotationSpeed = Phaser.Math.FloatBetween(-0.003, 0.003);
    this.susSprite.velocityX = Phaser.Math.FloatBetween(-0.4, -0.7);

    // Star click event
    this.star.on('pointerdown', () => {
        if (!this.star.visible || gameOver) return;
        lives += 3;
        livesText.setText('Lives: ' + lives);
        this.ball.setScale(this.ball.scaleX * 1.2, this.ball.scaleY * 1.2);
        this.ball.body.velocity.x *= 0.9;
        this.ball.body.velocity.y *= 0.9;
        this.star.setVisible(false);
        this.star.x = -100; this.star.y = -100;
        if (hideStarTimer) this.time.removeEvent(hideStarTimer);
    });

    // Heart click event
    this.heartPower.on('pointerdown', () => {
        if (!this.heartPower.visible || gameOver) return;
        lives += 2;
        livesText.setText('Lives: ' + lives);
        this.ball.setScale(0.5, 0.5); // restore to original size
        this.heartPower.setVisible(false);
        this.heartPower.x = -100; this.heartPower.y = -100;
        if (hideHeartTimer) this.time.removeEvent(hideHeartTimer);
    });

    // Slow click event
    this.slowPower.on('pointerdown', () => {
        if (!this.slowPower.visible || gameOver) return;
        this.ball.body.velocity.x *= 0.7;
        this.ball.body.velocity.y *= 0.7;
        this.slowPower.setVisible(false);
        this.slowPower.x = -100; this.slowPower.y = -100;
        if (hideSlowTimer) this.time.removeEvent(hideSlowTimer);
    });

    // Function to show the star at a random position
    const showStar = () => {
        if (gameOver) return;
        let x = Phaser.Math.Between(50, WIDTH - 50);
        let y = Phaser.Math.Between(50, HEIGHT - 50);
        this.star.setPosition(x, y).setVisible(true);
        hideStarTimer = this.time.delayedCall(1700, () => { // 1.7 seconds
            this.star.setVisible(false);
            this.star.x = -100; this.star.y = -100;
        });
    };
    // Function to show the heart at a random position
    const showHeart = () => {
        if (gameOver) return;
        let x = Phaser.Math.Between(50, WIDTH - 50);
        let y = Phaser.Math.Between(50, HEIGHT - 50);
        this.heartPower.setPosition(x, y).setVisible(true);
        hideHeartTimer = this.time.delayedCall(1200, () => { // 1.2 seconds
            this.heartPower.setVisible(false);
            this.heartPower.x = -100; this.heartPower.y = -100;
        });
    };
    // Function to show the slow at a random position
    const showSlow = () => {
        if (gameOver) return;
        let x = Phaser.Math.Between(50, WIDTH - 50);
        let y = Phaser.Math.Between(50, HEIGHT - 50);
        this.slowPower.setPosition(x, y).setVisible(true);
        hideSlowTimer = this.time.delayedCall(1000, () => { // 1 second
            this.slowPower.setVisible(false);
            this.slowPower.x = -100; this.slowPower.y = -100;
        });
    };

    // Initial random positions for power-ups
    showStar();
    showHeart();
    showSlow();

    // Repeatedly show power-ups at intervals
    this.time.addEvent({
        delay: 8000, // 8 seconds
        callback: () => {
            if (gameOver) return;
            // Randomly hide and show power-ups
            if (Math.random() < 0.5) {
                this.star.setVisible(false);
                this.star.x = -100; this.star.y = -100;
            } else {
                showStar();
            }
            if (Math.random() < 0.5) {
                this.heartPower.setVisible(false);
                this.heartPower.x = -100; this.heartPower.y = -100;
            } else {
                showHeart();
            }
            if (Math.random() < 0.5) {
                this.slowPower.setVisible(false);
                this.slowPower.x = -100; this.slowPower.y = -100;
            } else {
                showSlow();
            }
        },
        loop: true
    });

    // Update function for advanced features
    this.tweens.add({
        targets: this.bgStars,
        alpha: 0.2,
        duration: 1500,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
    });
}

function update() {
    // Update timer display
    if (!gameOver) {
        let elapsed = (this.time.now - startTime) / 1000;
        timerText.setText('Time: ' + elapsed.toFixed(1) + 's');
    }
    // Update ball and star positions for parallax effect
    this.bgStars.forEach((star, index) => {
        star.x -= 0.5 + index * 0.05; // Varying speed for parallax
        if (star.x < -10) {
            star.x = WIDTH + Phaser.Math.Between(0, 10);
            star.y = Phaser.Math.Between(0, HEIGHT);
            star.setAlpha(Math.random() * 0.7 + 0.3);
        }
    });
    // Animate sus.png gliding and rotating in the background
    if (this.susSprite) {
        this.susSprite.x += this.susSprite.velocityX;
        this.susSprite.rotation += this.susSprite.rotationSpeed;
        if (this.susSprite.x < -60) {
            this.susSprite.x = WIDTH + 60;
            this.susSprite.y = Phaser.Math.Between(60, HEIGHT - 60);
            this.susSprite.rotationSpeed = Phaser.Math.FloatBetween(-0.003, 0.003);
            this.susSprite.velocityX = Phaser.Math.FloatBetween(-0.4, -0.7);
        }
    }
}